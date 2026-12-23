// PATCH /api/owner/stripe — turn online card payments on or off for the owner's restaurant.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { badRequest, readJson, requireOwnerApi } from "@/lib/owner";

const schema = z.object({ acceptsOnlinePayment: z.boolean() });

export async function PATCH(request: Request) {
  const auth = await requireOwnerApi();
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);
  if (parsed.data.acceptsOnlinePayment && !auth.restaurant.stripeChargesEnabled) {
    return NextResponse.json({ error: "Finish connecting Stripe first." }, { status: 409 });
  }
  await prisma.restaurant.update({ where: { id: auth.restaurant.id }, data: { acceptsOnlinePayment: parsed.data.acceptsOnlinePayment } });
  return NextResponse.json({ ok: true });
}
