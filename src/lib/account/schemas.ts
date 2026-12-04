import * as z from "zod";
import { isPkMobile, PROVINCES } from "@/data/locations";

/**
 * The rules for account data. The browser uses them for quick feedback and the server uses the very same ones
 * to decide what to accept, because a form on its own can always be bypassed.
 */
const email = z.string().trim().toLowerCase().max(160).pipe(z.email("Please enter a valid email address."));
const name = z.string().trim().min(2, "Please enter your name.").max(80, "That name is too long.");
const phone = z.string().trim().refine(isPkMobile, "Enter a Pakistani mobile number, like 0300 1234567.");
export const passwordRule = z.string().min(8, "Use at least 8 characters.").max(128, "That password is too long.");

export const registerSchema = z.object({ name, email, phone, password: passwordRule, newsletter: z.boolean().optional() });
export const loginSchema = z.object({ email, password: z.string().min(1, "Please enter your password.").max(128) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ code: z.string().min(10).max(500), password: passwordRule });
export const verifySchema = z.object({ code: z.string().min(10).max(500) });

export const profilePatchSchema = z
  .object({ name, phone, newsletter: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update.");

export const addressSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().trim().min(1, "Give this address a label.").max(40),
  isDefault: z.boolean(),
  fullName: z.string().trim().min(2, "Please enter the full name.").max(80),
  phone,
  line1: z.string().trim().min(4, "Please enter the street address.").max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2, "Please choose a city.").max(60),
  province: z.enum(PROVINCES),
  postalCode: z.string().trim().max(10).optional(),
});
export const addressesSchema = z.array(addressSchema).max(10, "You can save up to 10 addresses.");

export const changePasswordSchema = z.object({ currentPassword: z.string().min(1, "Please enter your current password.").max(128), newPassword: passwordRule });
export const deleteAccountSchema = z.object({ password: z.string().min(1, "Please enter your password.").max(128) });
