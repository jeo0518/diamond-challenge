// Online card payments with Stripe Connect. The organizer pays the whole order:
//   1. Submit → Stripe Checkout. The card is AUTHORIZED (held), not charged. The charge is
//      made on behalf of the restaurant (its name on the card statement) and the money goes
//      to the restaurant's own Stripe account (GroupGrub never holds it).
//   2. Restaurant accepts → the hold is CAPTURED (charged).
//   3. Restaurant rejects, or organizer cancels before acceptance → the hold is RELEASED.
// Restaurants that haven't connected Stripe (or turned it off) stay "pay at pickup".
// Note: card holds only last about a week, so restaurants should accept soon after submit.
import type { GroupOrder } from "@prisma/client";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { changeStatus } from "@/lib/groupOrders";
import { priceGroupOrder } from "@/lib/groupOrderPricing";
import { notifyNewOrder } from "@/lib/notifications";

type RestaurantPayInfo = { acceptsOnlinePayment: boolean; stripeChargesEnabled: boolean; stripeAccountId: string | null };

/** Does this restaurant take card payments online right now? */
export function takesCards(r: RestaurantPayInfo): boolean {
  return Boolean(getStripe() && r.acceptsOnlinePayment && r.stripeChargesEnabled && r.stripeAccountId);
}

export const PAYMENT_LABELS: Record<string, string> = {
  PENDING: "Waiting for card payment",
  AUTHORIZED: "Card held — charged when the restaurant accepts",
  PAID: "Paid by card",
  RELEASED: "Card hold released — not charged",
};

/**
 * Starts Stripe Checkout for an order that passed the submit checks. Locks the order
 * (no more item changes) until the organizer pays or cancels the payment.
 */
export async function startCheckout(
  order: GroupOrder & { restaurant: { name: string; stripeAccountId: string | null }; organizer: { email: string } },
  totalCents: number,
  itemCount: number,
  baseUrl: string,
): Promise<string> {
  const stripe = getStripe()!;
  // Replace any earlier unfinished checkout for this order.
  if (order.stripeCheckoutSessionId) await expireQuietly(order.stripeCheckoutSessionId);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: order.organizer.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: totalCents,
          product_data: { name: `Group order: ${order.eventName}`, description: `${order.restaurant.name} · ${itemCount} items` },
        },
      },
    ],
    payment_intent_data: {
      capture_method: "manual", // hold now, charge when the restaurant accepts
      on_behalf_of: order.restaurant.stripeAccountId!, // the restaurant is the seller (merchant of record)
      transfer_data: { destination: order.restaurant.stripeAccountId! }, // and receives the money
      metadata: { orderId: order.id },
    },
    metadata: { orderId: order.id },
    success_url: `${baseUrl}/api/group-orders/${order.id}/payment/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/group/${order.id}?payment=cancelled`,
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60, // the order stays locked at most ~30 minutes
  });

  await prisma.groupOrder.update({
    where: { id: order.id },
    data: {
      paymentStatus: "PENDING",
      stripeCheckoutSessionId: session.id,
      // Close the share link while paying, so the order can't change under the payment.
      participantDeadline: order.participantDeadline > new Date() ? new Date() : undefined,
    },
  });
  return session.url!;
}

async function expireQuietly(sessionId: string) {
  try {
    await getStripe()!.checkout.sessions.expire(sessionId);
  } catch {
    // Already completed or expired — nothing to do.
  }
}

/** The organizer left checkout without paying: unlock the order so it can be edited again. */
export async function cancelCheckout(order: GroupOrder) {
  if (order.paymentStatus !== "PENDING") return;
  if (order.stripeCheckoutSessionId) await expireQuietly(order.stripeCheckoutSessionId);
  await prisma.groupOrder.updateMany({ where: { id: order.id, paymentStatus: "PENDING" }, data: { paymentStatus: null, stripeCheckoutSessionId: null } });
}

/**
 * Called when the organizer returns from Stripe, and by the Stripe webhook (whichever is first).
 * If the card was authorized, freezes the totals and submits the order. Safe to call twice.
 * Returns the order id, or null if the session isn't for a pending order.
 */
export async function finishCheckout(sessionId: string, baseUrl: string): Promise<{ orderId: string; submitted: boolean } | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["payment_intent"] });
  const orderId = session.metadata?.orderId;
  if (!orderId) return null;

  const order = await prisma.groupOrder.findUnique({
    where: { id: orderId },
    include: { restaurant: { include: { discountTiers: true, priceRules: true } }, lines: { include: { menuItem: true } } },
  });
  if (!order || order.stripeCheckoutSessionId !== sessionId) return null;
  if (order.status !== "COLLECTING") return { orderId, submitted: true }; // already done
  if (order.paymentStatus !== "PENDING") return { orderId, submitted: false };

  const intent = session.payment_intent as Stripe.PaymentIntent | null;
  if (session.status !== "complete" || !intent || intent.status !== "requires_capture") {
    if (session.status === "expired") await cancelCheckout(order);
    return { orderId, submitted: false };
  }

  // Price again on the server; it must match what the card was authorized for.
  const bulkRules = new Map(order.lines.map((l) => [l.menuItemId, l.menuItem]));
  const price = priceGroupOrder(order.lines, bulkRules, order.restaurant, order.fulfillment, order.scheduledFor);
  if (price.total !== intent.amount) {
    await stripe.paymentIntents.cancel(intent.id).catch(() => null);
    await prisma.groupOrder.update({ where: { id: order.id }, data: { paymentStatus: null, stripeCheckoutSessionId: null } });
    console.error(`[payments] Amount changed during checkout for order ${order.id}; hold released.`);
    return { orderId, submitted: false };
  }

  try {
    await prisma.$transaction((tx) =>
      changeStatus(tx, order, "SUBMITTED", order.organizerId, `${price.totalQty} items sent to the restaurant · card held`, {
        subtotalCents: price.subtotal,
        discountCents: price.discount,
        feesCents: price.fees,
        totalCents: price.total,
        priceRuleLabel: price.priceRuleLabel,
        submittedAt: new Date(),
        paymentStatus: "AUTHORIZED",
        stripePaymentIntentId: intent.id,
      }),
    );
  } catch {
    // Someone else (the webhook or the browser) finished it at the same moment.
    return { orderId, submitted: true };
  }
  await notifyNewOrder(order.id, baseUrl);
  return { orderId, submitted: true };
}

/** Restaurant accepted: charge the held card. Throws a readable error if it fails. */
export async function capturePayment(order: GroupOrder) {
  if (order.paymentStatus !== "AUTHORIZED" || !order.stripePaymentIntentId) return;
  try {
    await getStripe()!.paymentIntents.capture(order.stripePaymentIntentId);
  } catch (e) {
    console.error("[payments] Capture failed:", (e as Error).message);
    throw new Error(
      "The card couldn't be charged (holds expire after about a week). Ask the organizer to pay at pickup, or reject the order.",
    );
  }
  await prisma.groupOrder.update({ where: { id: order.id }, data: { paymentStatus: "PAID" } });
}

/** Order rejected or cancelled before acceptance: release the held card. */
export async function releasePayment(order: GroupOrder) {
  if (order.paymentStatus === "PENDING") return cancelCheckout(order);
  if (order.paymentStatus !== "AUTHORIZED" || !order.stripePaymentIntentId) return;
  try {
    await getStripe()!.paymentIntents.cancel(order.stripePaymentIntentId);
  } catch (e) {
    console.error("[payments] Releasing the hold failed:", (e as Error).message);
  }
  await prisma.groupOrder.update({ where: { id: order.id }, data: { paymentStatus: "RELEASED" } });
}
