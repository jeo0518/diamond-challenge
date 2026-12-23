// Shared by the /api/account routes: the logged-in user (any role) plus their password hash.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export async function requireAccountApi() {
  const me = await getCurrentUser();
  if (!me) return { error: NextResponse.json({ error: "Please log in." }, { status: 401 }) };
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  return { user };
}

/** Checks a typed password against the stored hash. */
export const passwordMatches = (typed: string, hash: string) => bcrypt.compare(typed, hash);

export const wrongPassword = () => NextResponse.json({ error: "Your current password is wrong." }, { status: 400 });
