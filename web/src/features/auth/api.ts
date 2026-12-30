import { ApiError, type ApiSuccessResponse, apiPost } from "@/lib/api-client";

import {
  type EmailRequest,
  type RegistrationRequest,
  type RegistrationResponseData,
  type VerifyEmailRequest,
  emailRequestSchema,
  emptyAuthResponseDataSchema,
  registrationRequestSchema,
  registrationResponseDataSchema,
  verifyEmailRequestSchema,
} from "./schemas";

const AUTH_ENDPOINTS = {
  register: "/auth/register/",
  verifyEmail: "/auth/verify-email/",
  resendVerification: "/auth/resend-verification/",
} as const;

/**
 * Registers a student account without creating a session.
 * Expects `201 Created` with `{ verification_required: true }`.
 */
export async function registerStudent(
  input: RegistrationRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<RegistrationResponseData>> {
  const payload = registrationRequestSchema.parse(input);
  const response = await apiPost<RegistrationResponseData>(
    AUTH_ENDPOINTS.register,
    payload,
    options,
  );

  const parsedData = registrationResponseDataSchema.safeParse(response.data);
  if (!parsedData.success) {
    throw new ApiError("The server returned an unexpected response format.");
  }

  return {
    ...response,
    data: parsedData.data,
  };
}

/**
 * Verifies a student email address using a 6-character numeric OTP string.
 * Does not issue tokens; callers should direct the student to `/login`.
 */
export async function verifyEmail(
  input: VerifyEmailRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Record<string, never>>> {
  const payload = verifyEmailRequestSchema.parse(input);
  const response = await apiPost<Record<string, never>>(
    AUTH_ENDPOINTS.verifyEmail,
    payload,
    options,
  );

  if (!emptyAuthResponseDataSchema.safeParse(response.data).success) {
    throw new ApiError("The server returned an unexpected response format.");
  }

  return response;
}

/**
 * Requests another email verification code.
 * Backend returns a neutral acknowledgment regardless of account existence.
 */
export async function resendVerification(
  input: EmailRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Record<string, never>>> {
  const payload = emailRequestSchema.parse(input);
  const response = await apiPost<Record<string, never>>(
    AUTH_ENDPOINTS.resendVerification,
    payload,
    options,
  );

  if (!emptyAuthResponseDataSchema.safeParse(response.data).success) {
    throw new ApiError("The server returned an unexpected response format.");
  }

  return response;
}

