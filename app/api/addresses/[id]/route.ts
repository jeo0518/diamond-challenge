// DELETE /api/addresses/[id] — remove one of YOUR saved addresses.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireRoleApi("CUSTOMER");
  if (auth.error) return auth.error;
  const { id } = await params;
  const removed = await prisma.savedAddress.deleteMany({ where: { id, userId: auth.user.id } });
  if (removed.count === 0) return NextResponse.json({ error: "Address not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
