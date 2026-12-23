// /owner/payments — connect the restaurant's Stripe account and turn card payments on/off.
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireOwnerPage } from "@/lib/owner";
import { getStripe } from "@/lib/stripe";
import { accountReadiness } from "@/lib/stripeAccounts";
import NeedsRestaurant from "@/components/owner/NeedsRestaurant";
import SampleBadge from "@/components/SampleBadge";
import { Card } from "@/components/owner/ui";
import { ConnectStripeButton, OnlinePaymentToggle } from "@/components/owner/PaymentsControls";

export const metadata: Metadata = { title: "Payments — GroupGrub" };

export default async function OwnerPaymentsPage() {
  const { restaurant } = await requireOwnerPage();
  if (!restaurant) return <NeedsRestaurant title="Payments" />;
  const stripe = getStripe();

  // Refresh "can take payments" from Stripe whenever the owner looks at this page (e.g. after signing up).
  let chargesEnabled = restaurant.stripeChargesEnabled;
  let detailsSubmitted = false;
  if (stripe && restaurant.stripeAccountId) {
    try {
      const ready = await accountReadiness(stripe, restaurant.stripeAccountId);
      chargesEnabled = ready.canReceive;
      detailsSubmitted = !ready.needsInfo;
      if (chargesEnabled !== restaurant.stripeChargesEnabled) {
        await prisma.restaurant.update({ where: { id: restaurant.id }, data: { stripeChargesEnabled: chargesEnabled } });
      }
    } catch (e) {
      console.error("[payments] Couldn't check the Stripe account:", (e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        {restaurant.isSample && <SampleBadge className="mb-2" />}
        <h1 className="text-2xl font-bold">Payments</h1>
        <p className="text-gray-600">
          By default, organizers pay you directly (e.g. at pickup). With online payments, the organizer pays by card when sending
          the order: the card is <b>held</b> when they submit, <b>charged when you accept</b>, and <b>released</b> if you reject it
          or they cancel first. Money goes to your own Stripe account; GroupGrub never holds it.
        </p>
      </div>

      {!stripe ? (
        <Card>
          <p className="text-sm text-gray-600" data-testid="payments-off">
            Online payments aren&apos;t set up on this site yet, so all orders are pay-at-pickup. (The site&apos;s team adds Stripe keys to turn this on.)
          </p>
        </Card>
      ) : !restaurant.stripeAccountId ? (
        <Card title="Connect Stripe">
          <p className="text-sm text-gray-600">Stripe asks for your business details and the bank account to pay out to. It takes about 10 minutes.</p>
          <ConnectStripeButton label="Connect with Stripe" />
        </Card>
      ) : !chargesEnabled ? (
        <Card title="Finish connecting Stripe">
          <p className="text-sm text-amber-800" data-testid="stripe-incomplete">
            {detailsSubmitted ? "Stripe is still reviewing your details. Check back soon." : "Your Stripe sign-up isn't finished yet."}
          </p>
          <ConnectStripeButton label="Continue Stripe sign-up" />
        </Card>
      ) : (
        <Card title="Stripe connected ✓">
          <OnlinePaymentToggle initial={restaurant.acceptsOnlinePayment} />
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
            <li>Accept orders within a few days: card holds expire after about a week.</li>
            <li>Once you accept, the organizer can&apos;t cancel in the app. Refunds are done in your Stripe dashboard.</li>
          </ul>
        </Card>
      )}
    </div>
  );
}
