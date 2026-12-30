import { z } from "zod";

export const EMAIL_MAX_LENGTH = 254;
export const NAME_MAX_LENGTH = 150;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;
export const OTP_COOLDOWN_SECONDS = 60;

/**
 * Mirrors `NormalizedEmailField` in backend `core/accounts/serializers.py`:
 * trims surrounding whitespace, lowercases, and enforces max length 254.
 */
export const normalizedEmailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(EMAIL_MAX_LENGTH, `Email must be at most ${EMAIL_MAX_LENGTH} characters.`)
  .pipe(z.email("Enter a valid email address."));

/**
 * Mirrors `PasswordField` (`SecretField`): never trims whitespace.
 */
export const passwordSchema = z
  .string({ error: "Enter a password." })
  .min(1, "Enter a password.")
  .min(
    PASSWORD_MIN_LENGTH,
    `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
  )
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
  );

export const passwordConfirmationSchema = z
  .string({ error: "Confirm your password." })
  .min(1, "Confirm your password.")
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
  );

export const optionalNameSchema = z
  .string()
  .trim()
  .max(NAME_MAX_LENGTH, `Must be at most ${NAME_MAX_LENGTH} characters.`);

/**
 * Mirrors `VerifyEmailRequest.otp`: strictly a 6-character numeric string
 * so leading zeros are preserved and non-string inputs are rejected.
 */
const OTP_REGEX = new RegExp(`^[0-9]{${OTP_LENGTH}}$`);

export const otpSchema = z
  .string({ error: "Enter the 6-digit verification code." })
  .regex(OTP_REGEX, `Enter the exact ${OTP_LENGTH}-digit numeric code.`);

export const emptyAuthResponseDataSchema = z.strictObject({});

/**
 * Strict schema for `POST /api/v1/auth/register/`.
 * Rejects unknown fields (including role, institution, and privilege flags).
 */
export const registrationRequestSchema = z
  .strictObject({
    email: normalizedEmailSchema,
    password: passwordSchema,
    password_confirmation: passwordConfirmationSchema,
    first_name: optionalNameSchema.optional(),
    last_name: optionalNameSchema.optional(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Passwords do not match.",
    path: ["password_confirmation"],
  });

export const registrationResponseDataSchema = z.strictObject({
  verification_required: z.literal(true),
});

/**
 * Strict schema for `POST /api/v1/auth/verify-email/`.
 */
export const verifyEmailRequestSchema = z.strictObject({
  email: normalizedEmailSchema,
  otp: otpSchema,
});

/**
 * Strict schema for `POST /api/v1/auth/resend-verification/`.
 */
export const emailRequestSchema = z.strictObject({
  email: normalizedEmailSchema,
});

export type RegistrationRequest = z.infer<typeof registrationRequestSchema>;
export type RegistrationResponseData = z.infer<
  typeof registrationResponseDataSchema
>;
export type VerifyEmailRequest = z.infer<typeof verifyEmailRequestSchema>;
export type EmailRequest = z.infer<typeof emailRequestSchema>;

