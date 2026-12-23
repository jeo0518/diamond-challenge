// POST /api/addresses — save a delivery address to your account (customers only, max 10).
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { badRequest, readJson } from "@/lib/owner";
import { MAX_SAVED_ADDRESSES, savedAddressSchema } from "@/lib/validation/address";

export async function POST(request: Request) {
  const auth = await requireRoleApi("CUSTOMER");
  if (auth.error) return auth.error;
  const parsed = savedAddressSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);

  const count = await prisma.savedAddress.count({ where: { userId: auth.user.id } });
  if (count >= MAX_SAVED_ADDRESSES) {
    return NextResponse.json({ error: `You can save up to ${MAX_SAVED_ADDRESSES} addresses. Delete one first.` }, { status: 409 });
  }
  // Don't save the exact same address twice.
  const same = await prisma.savedAddress.findFirst({ where: { userId: auth.user.id, address: parsed.data.address } });
  if (same) return NextResponse.json({ id: same.id }, { status: 200 });

  const saved = await prisma.savedAddress.create({ data: { ...parsed.data, userId: auth.user.id } });
  return NextResponse.json({ id: saved.id }, { status: 201 });
}
