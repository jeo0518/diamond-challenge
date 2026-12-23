// Order emails. Restaurants hear about new and cancelled orders; organizers hear
// when their order is accepted, rejected, ready, or gets a note from the restaurant.
// Participants have no account (and no email), so the organizer passes news along.
// A failed email never blocks the order action itself (see lib/email.ts).
import { prisma } from "@/lib/db";
import { buildEmail, sendEmail } from "@/lib/email";
import { formatCents, formatDateTime } from "@/lib/format";

async function loadOrder(orderId: string) {
  return prisma.groupOrder.findUnique({
    where: { id: orderId },
    include: {
      restaurant: { include: { owner: { select: { email: true, name: true } } } },
      organizer: { select: { email: true, name: true, phone: true } },
      lines: { select: { quantity: true, participantName: true } },
    },
  });
}
type Order = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

const items = (o: Order) => o.lines.reduce((n, l) => n + l.quantity, 0);
const when = (o: Order) =>
  `${o.fulfillment === "PICKUP" ? "Pickup" : `Delivery to ${o.deliveryAddress}`} on ${formatDateTime(o.scheduledFor)}`;

async function safely(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    console.error("[email] Couldn't build or send an order email:", (e as Error).message);
  }
}

/** To the restaurant: a new group order is waiting for Accept/Reject. */
export function notifyNewOrder(orderId: string, baseUrl: string) {
  return safely(async () => {
    const o = await loadOrder(orderId);
    if (!o) return;
    const people = new Set(o.lines.map((l) => l.participantName)).size;
    await sendEmail(
      buildEmail(
        o.restaurant.owner.email,
        `New group order: ${o.eventName} (${items(o)} items, ${formatDateTime(o.scheduledFor)})`,
        [
          `Hi ${o.restaurant.owner.name},`,
          `${o.organizer.name} sent ${o.restaurant.name} a group order.`,
          `${o.eventName}\n${when(o)}\n${items(o)} items for ${people} ${people === 1 ? "person" : "people"} · total ${formatCents(o.totalCents)}${o.paymentStatus === "AUTHORIZED" ? " · card held (charged when you accept)" : ""}`,
          "Please accept or reject it soon so the organizer can plan.",
        ],
        { label: "Review the order", url: `${baseUrl}/owner/orders/${o.id}` },
      ),
    );
  });
}

/** To the restaurant: the organizer cancelled an order that was already sent. */
export function notifyCancelledToRestaurant(orderId: string, reason: string | undefined, baseUrl: string) {
  return safely(async () => {
    const o = await loadOrder(orderId);
    if (!o) return;
    await sendEmail(
      buildEmail(
        o.restaurant.owner.email,
        `Cancelled: ${o.eventName} (${formatDateTime(o.scheduledFor)})`,
        [
          `Hi ${o.restaurant.owner.name},`,
          `${o.organizer.name} cancelled the group order "${o.eventName}" (${when(o)}). You don't need to prepare it.`,
          ...(reason ? [`Their reason: ${reason}`] : []),
        ],
        { label: "See the order", url: `${baseUrl}/owner/orders/${o.id}` },
      ),
    );
  });
}

const STATUS_MESSAGES: Record<string, (o: Order) => { subject: string; body: string }> = {
  ACCEPTED: (o) => ({
    subject: `Accepted: ${o.eventName}`,
    body: `Good news! ${o.restaurant.name} accepted your group order. ${when(o)}. Total: ${formatCents(o.totalCents)}${o.paymentStatus === "PAID" ? " — your card has now been charged." : " (pay the restaurant directly)."}`,
  }),
  REJECTED: (o) => ({
    subject: `Not accepted: ${o.eventName}`,
    body: `Sorry, ${o.restaurant.name} couldn't accept your group order "${o.eventName}".${o.rejectReason ? ` Their reason: ${o.rejectReason}` : ""} ${o.paymentStatus === "RELEASED" || o.paymentStatus === "AUTHORIZED" ? " Your card was not charged; the hold is released." : ""} You can reorder for another time or try another restaurant.`,
  }),
  READY: (o) => ({
    subject: `Ready: ${o.eventName}`,
    body:
      o.fulfillment === "PICKUP"
        ? `Your group order from ${o.restaurant.name} is ready for pickup at ${o.restaurant.address}.`
        : `Your group order from ${o.restaurant.name} is ready and will be delivered to ${o.deliveryAddress}.`,
  }),
};

/** To the organizer: their order was accepted, rejected, or is ready. Other statuses send nothing. */
export function notifyStatusToOrganizer(orderId: string, status: string, baseUrl: string) {
  const message = STATUS_MESSAGES[status];
  if (!message) return Promise.resolve();
  return safely(async () => {
    const o = await loadOrder(orderId);
    if (!o) return;
    const { subject, body } = message(o);
    await sendEmail(
      buildEmail(o.organizer.email, subject, [`Hi ${o.organizer.name},`, body, `Questions? Call ${o.restaurant.name} at ${o.restaurant.phone}.`], {
        label: "See your order",
        url: `${baseUrl}/orders/${o.id}`,
      }),
    );
  });
}

/** To the organizer: the restaurant left or changed a note. */
export function notifyOwnerNote(orderId: string, baseUrl: string) {
  return safely(async () => {
    const o = await loadOrder(orderId);
    if (!o?.ownerNote) return;
    await sendEmail(
      buildEmail(
        o.organizer.email,
        `Note from ${o.restaurant.name}: ${o.eventName}`,
        [`Hi ${o.organizer.name},`, `${o.restaurant.name} left a note about "${o.eventName}":`, `“${o.ownerNote}”`],
        { label: "See your order", url: `${baseUrl}/orders/${o.id}` },
      ),
    );
  });
}
