// PUT /api/account/email — change your login email (needs your current password).
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, readJson } from "@/lib/owner";
import { emailChangeSchema } from "@/lib/validation/auth";
import { passwordMatches, requireAccountApi, wrongPassword } from "@/lib/accountApi";
import { buildEmail, sendEmail } from "@/lib/email";

export async function PUT(request: Request) {
  const auth = await requireAccountApi();
  if (auth.error) return auth.error;
  const parsed = emailChangeSchema.safeParse(await readJson(request));
  if (!parsed.success) return badRequest(parsed.error.issues);
  const { email, currentPassword } = parsed.data;

  if (!(await passwordMatches(currentPassword, auth.user.passwordHash))) return wrongPassword();
  if (email === auth.user.email) return NextResponse.json({ ok: true });
  if (await prisma.user.findUnique({ where: { email } })) {
    return NextResponse.json({ error: "Another account already uses that email." }, { status: 409 });
  }

  const oldEmail = auth.user.email;
  await prisma.user.update({ where: { id: auth.user.id }, data: { email } });
  // Tell the OLD address, in case someone else made the change.
  await sendEmail(
    buildEmail(oldEmail, "Your GroupGrub email was changed", [
      `Hi ${auth.user.name},`,
      `The login email for your account was changed to ${email}. If this wasn't you, contact your organizer or our team right away.`,
    ]),
  );
  return NextResponse.json({ ok: true });
}
