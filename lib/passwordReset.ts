// "Forgot password" tokens. The emailed link holds a random token; the database
// stores only its sha256 hash. A token works once, for 1 hour.
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

export const RESET_TOKEN_MINUTES = 60;
const MAX_LINKS_PER_HOUR = 3; // stops someone from flooding a person's inbox

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a reset token for this user, or returns null if they've asked too many times this hour. */
export async function createResetToken(userId: string): Promise<string | null> {
  const recent = await prisma.passwordResetToken.count({
    where: { userId, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_LINKS_PER_HOUR) return null;

  const token = randomBytes(32).toString("base64url");
  await prisma.passwordResetToken.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60 * 1000) },
  });
  return token;
}

/** The token's record if it's valid (exists, unused, not expired), else null. */
export async function findValidToken(token: string) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true, email: true, role: true, name: true } } },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) return null;
  return record;
}
