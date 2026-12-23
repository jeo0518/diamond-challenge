// PUT /api/account/password — change your password (needs your current one).
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { badRequest, readJson } from "@/lib/owner";
import { passwordChangeSchema } from "@/lib/validation/auth";
import { passwordMatches, requireAccountApi, wrongPassword } from "@/lib/accountApi";
import { buildEmail, sendEmail } from "@/lib/email";

export async function PUT(request: Request) {
  const auth = await requireAccountApi();
  if (auth.error) return auth.error;
  const parsed = passwordChangeSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);

  if (!(await passwordMatches(parsed.data.currentPassword, auth.user.passwordHash))) return wrongPassword();
  await prisma.user.update({ where: { id: auth.user.id }, data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 10) } });
  await sendEmail(
    buildEmail(auth.user.email, "Your GroupGrub password was changed", [
      `Hi ${auth.user.name},`,
      "Your password was just changed from your account page. If this wasn't you, use “Forgot password?” on the login page right away.",
    ]),
  );
  return NextResponse.json({ ok: true });
}
