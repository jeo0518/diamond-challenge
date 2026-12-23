// The Stripe client, or null when online payments aren't set up on this site
// (no STRIPE_SECRET_KEY). Without it, every restaurant is "pay at pickup".
import Stripe from "stripe";

let client: Stripe | null = null;

export function paymentsConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) return null;
  if (client) return client;

  const config: Stripe.StripeConfig = {
    appInfo: { name: "GroupGrub" },
    // Use the standard fetch() for requests (built into Node 18+ and Vercel). It also works
    // behind proxies that set NODE_USE_ENV_PROXY=1, unlike Node's older http module.
    httpClient: Stripe.createFetchHttpClient(),
  };
  // TESTING ONLY: send Stripe calls to a local stand-in instead of api.stripe.com.
  // Never set this on the live site; it's refused with live keys.
  const base = process.env.STRIPE_API_BASE?.trim();
  if (base) {
    if (key.startsWith("sk_live_")) throw new Error("STRIPE_API_BASE can't be used with a live Stripe key.");
    const url = new URL(base);
    config.host = url.hostname;
    config.port = Number(url.port || (url.protocol === "https:" ? 443 : 80));
    config.protocol = url.protocol === "https:" ? "https" : "http";
  }
  client = new Stripe(key, config);
  return client;
}
