// POST /api/password/forgot — emails a password reset link.
// Always answers the same way, whether or not the email has an account,
// so nobody can use this form to find out who's signed up.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, readJson } from "@/lib/owner";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { createResetToken, RESET_TOKEN_MINUTES } from "@/lib/passwordReset";
import { buildEmail, sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/siteUrl";

export async function POST(request: Request) {
  const parsed = forgotPasswordSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const token = await createResetToken(user.id);
    if (token) {
      const link = `${siteUrl(request)}/reset-password?token=${token}`;
      await sendEmail(
        buildEmail(
          user.email,
          "Reset your GroupGrub password",
          [
            `Hi ${user.name},`,
            `Someone (hopefully you) asked to reset the password for your GroupGrub${user.role === "OWNER" ? " restaurant owner" : ""} account.`,
            `This link works once and expires in ${RESET_TOKEN_MINUTES} minutes. If you didn't ask for this, you can ignore this email — your password won't change.`,
          ],
          { label: "Choose a new password", url: link },
        ),
      );
    }
  }
  return NextResponse.json({ ok: true });
}
