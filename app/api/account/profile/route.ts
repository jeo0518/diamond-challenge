// PUT /api/account/profile — change your name and phone.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, readJson } from "@/lib/owner";
import { profileUpdateSchema } from "@/lib/validation/auth";
import { requireAccountApi } from "@/lib/accountApi";

export async function PUT(request: Request) {
  const auth = await requireAccountApi();
  if (auth.error) return auth.error;
  const parsed = profileUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);
  await prisma.user.update({ where: { id: auth.user.id }, data: { name: parsed.data.name, phone: parsed.data.phone ?? null } });
  return NextResponse.json({ ok: true });
}
