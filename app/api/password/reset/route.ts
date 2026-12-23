// POST /api/password/reset — sets a new password using the emailed link's token.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { badRequest, readJson } from "@/lib/owner";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { findValidToken } from "@/lib/passwordReset";
import { buildEmail, sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  const parsed = resetPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);

  const record = await findValidToken(parsed.data.token);
  if (!record) {
    return NextResponse.json({ error: "This reset link is invalid or has expired. Ask for a new one." }, { status: 400 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    // Use up this link and cancel any other unused ones.
    prisma.passwordResetToken.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: new Date() } }),
  ]);
  await sendEmail(
    buildEmail(record.user.email, "Your GroupGrub password was changed", [
      `Hi ${record.user.name},`,
      "Your password was just changed using a reset link. If this wasn't you, reset it again right away and tell your organizer or our team.",
    ]),
  );
  return NextResponse.json({ ok: true, role: record.user.role });
}
