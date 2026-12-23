// POST /api/group-orders/[id]/payment/cancel — the organizer gives up on paying for now; unlocks the order.
import { NextResponse } from "next/server";
import { requireOrganizerApi } from "@/lib/organizerApi";
import { cancelCheckout } from "@/lib/payments";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const auth = await requireOrganizerApi(id);
  if (auth.error) return auth.error;
  await cancelCheckout(auth.order);
  return NextResponse.json({ ok: true });
}
