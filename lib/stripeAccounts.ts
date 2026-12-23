// Restaurants' Stripe accounts, using Stripe's Accounts v2 API (what Stripe recommends for
// new Connect platforms). Each restaurant is the MERCHANT OF RECORD (its name is on the
// organizer's card statement): the charge is made on behalf of the restaurant and the money
// goes to it ("destination charges with on_behalf_of"). That needs two configurations:
//   - merchant  → card_payments  (it can be the seller on card payments)
//   - recipient → stripe_transfers (it can receive the money)
// With the restaurant as merchant, Stripe (not the site) covers disputes/negative balances.
import type Stripe from "stripe";

/** Creates the restaurant's Stripe account (Express-style dashboard). Returns its id. */
export async function createRestaurantAccount(
  stripe: Stripe,
  info: { email: string; name: string; restaurantId: string },
): Promise<string> {
  const account = await stripe.v2.core.accounts.create({
    contact_email: info.email,
    display_name: info.name,
    dashboard: "express",
    identity: { country: "US" },
    defaults: {
      currency: "usd",
      // Stripe covers losses (required for new platforms). For destination charges, Stripe
      // bills its processing fees to the platform (the site) either way.
      responsibilities: { fees_collector: "application", losses_collector: "stripe" },
    },
    configuration: {
      merchant: { mcc: "5812", capabilities: { card_payments: { requested: true } } }, // 5812 = restaurants
      recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } },
    },
    metadata: { restaurantId: info.restaurantId },
  });
  return account.id;
}

/** A one-time link to Stripe's hosted sign-up form for this account. */
export async function onboardingLink(stripe: Stripe, accountId: string, baseUrl: string): Promise<string> {
  const link = await stripe.v2.core.accountLinks.create({
    account: accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        refresh_url: `${baseUrl}/owner/payments?refresh=1`,
        return_url: `${baseUrl}/owner/payments?return=1`,
      },
    },
  });
  return link.url;
}

export type AccountReadiness = { canReceive: boolean; status: string; needsInfo: boolean };

/** Can this restaurant take card payments AND receive the money yet? (both "active" = ready) */
export async function accountReadiness(stripe: Stripe, accountId: string): Promise<AccountReadiness> {
  const account = await stripe.v2.core.accounts.retrieve(accountId, {
    include: ["configuration.merchant", "configuration.recipient", "requirements"],
  });
  const cards = account.configuration?.merchant?.capabilities?.card_payments?.status ?? "pending";
  const transfers = account.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status ?? "pending";
  const due = (account.requirements?.entries ?? []).length > 0;
  return { canReceive: cards === "active" && transfers === "active", status: `cards ${cards}, transfers ${transfers}`, needsInfo: due };
}
