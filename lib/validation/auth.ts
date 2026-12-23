// Zod schemas for sign-up and login input. Always checked on the server.
import { z } from "zod";

export const roleSchema = z.enum(["CUSTOMER", "OWNER"]);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(100, "Password is too long.");
export const emailSchema = z.string().trim().toLowerCase().email("Please enter a valid email.").max(200);
const nameSchema = z.string().trim().min(1, "Please enter your name.").max(100);
const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .optional()
  .transform((v) => (v ? v : undefined));

export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  // Optional. For customers it's the organizer contact restaurants see.
  phone: phoneSchema,
  role: roleSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(100),
  role: roleSchema, // which login page they used
});

// ----- forgot / reset password -----
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });

// ----- account page -----
export const profileUpdateSchema = z.object({ name: nameSchema, phone: phoneSchema });
export const emailChangeSchema = z.object({ email: emailSchema, currentPassword: z.string().min(1, "Enter your current password.").max(100) });
export const passwordChangeSchema = z.object({ currentPassword: z.string().min(1, "Enter your current password.").max(100), newPassword: passwordSchema });
