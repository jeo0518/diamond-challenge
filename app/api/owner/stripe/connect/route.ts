// POST /api/owner/stripe/connect — sends the owner to Stripe's own sign-up form to connect
// their restaurant's Stripe account (where card payments are paid out to).
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireOwnerApi } from "@/lib/owner";
import { getStripe } from "@/lib/stripe";
import { siteUrl } from "@/lib/siteUrl";

export async function POST(request: Request) {
  const auth = await requireOwnerApi();
  if (auth.error) return auth.error;
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Online payments aren't set up on this site yet." }, { status: 404 });

  try {
    let accountId = auth.restaurant.stripeAccountId;
    if (!accountId) {
      const account = await stripe.accounts.create({
        type: "express",
        country: "US",
        email: auth.user.email,
        business_profile: { name: auth.restaurant.name },
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        metadata: { restaurantId: auth.restaurant.id },
      });
      accountId = account.id;
      await prisma.restaurant.update({ where: { id: auth.restaurant.id }, data: { stripeAccountId: accountId } });
    }
    const base = siteUrl(request);
    const link = await stripe.accountLinks.create({
      account: accountId,
      type: "account_onboarding",
      refresh_url: `${base}/owner/payments?refresh=1`,
      return_url: `${base}/owner/payments?return=1`,
    });
    return NextResponse.json({ url: link.url });
  } catch (e) {
    const err = e as Error & { type?: string };
    console.error("[payments] Connect failed:", err.message);
    // Stripe answered but refused (e.g. the site's Stripe account hasn't turned on Connect):
    // that's a site setup problem, not something the owner can fix by retrying.
    if (err.type && err.type !== "StripeConnectionError") {
      return NextResponse.json(
        { error: "Online payments aren't fully set up on this site yet. Please tell the site's team (details are in the server log)." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Couldn't reach Stripe. Please try again in a minute." }, { status: 502 });
  }
}
