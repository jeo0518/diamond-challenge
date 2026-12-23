// GET /api/group-orders/[id]/payment/return?session_id=… — Stripe sends the organizer here after paying.
import { NextResponse } from "next/server";
import { finishCheckout } from "@/lib/payments";
import { siteUrl } from "@/lib/siteUrl";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  const base = siteUrl(request);
  const result = sessionId ? await finishCheckout(sessionId, base).catch(() => null) : null;
  if (result?.submitted && result.orderId === id) return NextResponse.redirect(`${base}/orders/${id}?paid=1`);
  return NextResponse.redirect(`${base}/group/${id}?payment=failed`);
}
