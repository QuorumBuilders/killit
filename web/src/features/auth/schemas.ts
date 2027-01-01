import { z } from "zod";

export const EMAIL_MAX_LENGTH = 254;
export const NAME_MAX_LENGTH = 150;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_MIN_LENGTH = 8;
export const OTP_LENGTH = 6;
export const OTP_COOLDOWN_SECONDS = 60;
export const GOOGLE_ID_TOKEN_MAX_LENGTH = 8192;
export const REFRESH_TOKEN_MAX_LENGTH = 4096;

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

/**
 * Mirrors `LoginRequest.password` (`PasswordField`): never trims whitespace
 * and does not enforce registration-only minimum-length rules on sign-in.
 */
export const loginPasswordSchema = z
  .string({ error: "Enter your password." })
  .min(1, "Enter your password.")
  .max(
    PASSWORD_MAX_LENGTH,
    `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
  );

/**
 * Strict schema for `POST /api/v1/auth/login/`.
 */
export const loginRequestSchema = z.strictObject({
  email: normalizedEmailSchema,
  password: loginPasswordSchema,
});

/**
 * Strict schema for `POST /api/v1/auth/google/`.
 */
export const googleRequestSchema = z.strictObject({
  id_token: z
    .string({ error: "Google sign-in token is missing." })
    .min(1, "Google sign-in token is missing.")
    .max(GOOGLE_ID_TOKEN_MAX_LENGTH, "Google sign-in token is invalid."),
});

/**
 * Strict schema for `POST /api/v1/auth/token/refresh/` and `/auth/logout/`.
 */
export const refreshRequestSchema = z.strictObject({
  refresh: z
    .string({ error: "Refresh token is missing." })
    .min(1, "Refresh token is missing.")
    .max(REFRESH_TOKEN_MAX_LENGTH, "Refresh token is invalid."),
});

/**
 * Strict token pair returned by login, Google sign-in, and token refresh.
 * Both `access` and `refresh` are required so rotation is always atomic.
 */
export const tokenPairSchema = z.strictObject({
  access: z.string().min(1),
  refresh: z.string().min(1),
});

/**
 * Strict schema for `POST /api/v1/auth/password-reset/confirm/`.
 */
export const passwordResetConfirmRequestSchema = z
  .strictObject({
    email: normalizedEmailSchema,
    otp: otpSchema,
    new_password: passwordSchema,
    password_confirmation: passwordConfirmationSchema,
  })
  .refine((data) => data.new_password === data.password_confirmation, {
    message: "Passwords do not match.",
    path: ["password_confirmation"],
  });

/**
 * Strict schema for `POST /api/v1/auth/password/change/`.
 */
export const passwordChangeRequestSchema = z
  .strictObject({
    current_password: loginPasswordSchema,
    new_password: passwordSchema,
    password_confirmation: passwordConfirmationSchema,
  })
  .refine((data) => data.new_password === data.password_confirmation, {
    message: "Passwords do not match.",
    path: ["password_confirmation"],
  });

/**
 * Strict response schema for `GET /api/v1/auth/me/` and `PATCH /api/v1/auth/me/`.
 */
export const profileSchema = z.strictObject({
  id: z.uuid(),
  email: z.string().min(1),
  first_name: z.string(),
  last_name: z.string(),
  role: z.enum(["student", "administrator"]),
  is_email_verified: z.boolean(),
});

/**
 * Strict schema for `PATCH /api/v1/auth/me/` (name fields only).
 */
export const profileUpdateRequestSchema = z.strictObject({
  first_name: optionalNameSchema.optional(),
  last_name: optionalNameSchema.optional(),
});

export type PasswordResetConfirmRequest = z.infer<
  typeof passwordResetConfirmRequestSchema
>;
export type PasswordChangeRequest = z.infer<typeof passwordChangeRequestSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type ProfileUpdateRequest = z.infer<typeof profileUpdateRequestSchema>;

export type RegistrationRequest = z.infer<typeof registrationRequestSchema>;
export type RegistrationResponseData = z.infer<
  typeof registrationResponseDataSchema
>;
export type VerifyEmailRequest = z.infer<typeof verifyEmailRequestSchema>;
export type EmailRequest = z.infer<typeof emailRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type GoogleRequest = z.infer<typeof googleRequestSchema>;
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;
export type TokenPair = z.infer<typeof tokenPairSchema>;
