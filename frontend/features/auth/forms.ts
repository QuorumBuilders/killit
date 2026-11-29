import { z } from "zod";

export const emailForm = z.object({ email: z.string().trim().max(254).pipe(z.email("Enter a valid email address.")) });
const password = z.string().min(1, "Enter your password.").max(128, "Use at most 128 characters.");
const newPassword = password.min(8, "Use at least 8 characters.");
const confirmation = z.string().min(1, "Confirm your password.");
const match = { path: ["password_confirmation"], message: "The passwords do not match." };

export const loginForm = emailForm.extend({ password });
export const registerForm = emailForm.extend({
  first_name: z.string().trim().max(150, "Use at most 150 characters."),
  last_name: z.string().trim().max(150, "Use at most 150 characters."),
  password: newPassword,
  password_confirmation: confirmation,
}).refine((values) => values.password === values.password_confirmation, match);
export const verifyForm = emailForm.extend({ otp: z.string().regex(/^\d{6}$/, "Enter the six-digit code.") });
export const resetForm = verifyForm.extend({ new_password: newPassword, password_confirmation: confirmation })
  .refine((values) => values.new_password === values.password_confirmation, match);

export type LoginRequest = z.infer<typeof loginForm>;
export type RegistrationRequest = z.infer<typeof registerForm>;
export type EmailRequest = z.infer<typeof emailForm>;
export type VerifyRequest = z.infer<typeof verifyForm>;
export type ResetRequest = z.infer<typeof resetForm>;
