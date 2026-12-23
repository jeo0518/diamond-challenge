// PUT    /api/favorites/[restaurantId] — star a restaurant (customers only)
// DELETE /api/favorites/[restaurantId] — unstar it
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRoleApi } from "@/lib/session";
import { isVisibleToCustomers } from "@/lib/visibility";

type Ctx = { params: Promise<{ restaurantId: string }> };

export async function PUT(_request: Request, { params }: Ctx) {
  const auth = await requireRoleApi("CUSTOMER");
  if (auth.error) return auth.error;
  const { restaurantId } = await params;
  const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
  if (!restaurant || !isVisibleToCustomers(restaurant)) return NextResponse.json({ error: "Restaurant not found." }, { status: 404 });
  await prisma.favorite.upsert({
    where: { userId_restaurantId: { userId: auth.user.id, restaurantId } },
    update: {},
    create: { userId: auth.user.id, restaurantId },
  });
  return NextResponse.json({ ok: true, favorite: true });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const auth = await requireRoleApi("CUSTOMER");
  if (auth.error) return auth.error;
  const { restaurantId } = await params;
  await prisma.favorite.deleteMany({ where: { userId: auth.user.id, restaurantId } });
  return NextResponse.json({ ok: true, favorite: false });
}
