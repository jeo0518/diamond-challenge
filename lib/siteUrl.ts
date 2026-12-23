// The site's address for links in emails, e.g. "https://groupgrub.vercel.app".
// Uses NEXTAUTH_URL (set on the live site); otherwise the address the request came in on.
export function siteUrl(request: Request): string {
  const configured = process.env.NEXTAUTH_URL?.trim().replace(/\/+$/, "");
  return configured || new URL(request.url).origin;
}
