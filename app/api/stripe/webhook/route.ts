// POST /api/stripe/webhook — Stripe tells us about payments even if the organizer closed the tab.
// Set up in Stripe's dashboard (see docs/DEPLOY.md) with STRIPE_WEBHOOK_SECRET.
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { cancelCheckout, finishCheckout } from "@/lib/payments";
import { siteUrl } from "@/lib/siteUrl";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !secret) return NextResponse.json({ error: "Payments aren't set up." }, { status: 404 });

  // Check the signature, so only Stripe can call this.
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Bad signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    await finishCheckout((event.data.object as Stripe.Checkout.Session).id, siteUrl(request));
  } else if (event.type === "checkout.session.expired") {
    const order = await prisma.groupOrder.findUnique({ where: { stripeCheckoutSessionId: (event.data.object as Stripe.Checkout.Session).id } });
    if (order) await cancelCheckout(order);
  } else if (event.type === "account.updated") {
    // (v1 accounts only. Accounts v2 restaurants are re-checked whenever the owner opens the Payments page.)
    const account = event.data.object as Stripe.Account;
    await prisma.restaurant.updateMany({ where: { stripeAccountId: account.id }, data: { stripeChargesEnabled: Boolean(account.charges_enabled) } });
  }
  return NextResponse.json({ received: true });
}
