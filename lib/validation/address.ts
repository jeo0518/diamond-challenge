import { z } from "zod";

export const MAX_SAVED_ADDRESSES = 10;

export const savedAddressSchema = z.object({
  label: z.string().trim().min(1, "Give the address a short name, like “School”.").max(40),
  address: z.string().trim().min(1, "Enter the address.").max(200),
  zip: z
    .string()
    .trim()
    .max(10)
    .regex(/^(\d{5}(-\d{4})?)?$/, "ZIP should look like 78701.")
    .optional()
    .transform((v) => (v ? v : null)),
});
