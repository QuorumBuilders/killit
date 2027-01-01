import {
  ApiError,
  type ApiSuccessResponse,
  apiGet,
  apiPatch,
  apiPost,
} from "@/lib/api-client";

import {
  type EmailRequest,
  type GoogleRequest,
  type LoginRequest,
  type PasswordChangeRequest,
  type PasswordResetConfirmRequest,
  type Profile,
  type ProfileUpdateRequest,
  type RefreshRequest,
  type RegistrationRequest,
  type RegistrationResponseData,
  type TokenPair,
  type VerifyEmailRequest,
  emailRequestSchema,
  emptyAuthResponseDataSchema,
  googleRequestSchema,
  loginRequestSchema,
  passwordChangeRequestSchema,
  passwordResetConfirmRequestSchema,
  profileSchema,
  profileUpdateRequestSchema,
  refreshRequestSchema,
  registrationRequestSchema,
  registrationResponseDataSchema,
  tokenPairSchema,
  verifyEmailRequestSchema,
} from "./schemas";

const AUTH_ENDPOINTS = {
  register: "/auth/register/",
  verifyEmail: "/auth/verify-email/",
  resendVerification: "/auth/resend-verification/",
  login: "/auth/login/",
  google: "/auth/google/",
  tokenRefresh: "/auth/token/refresh/",
  logout: "/auth/logout/",
  passwordResetRequest: "/auth/password-reset/request/",
  passwordResetConfirm: "/auth/password-reset/confirm/",
  passwordChange: "/auth/password/change/",
  me: "/auth/me/",
} as const;

function assertTokenPairResponse(
  response: ApiSuccessResponse<TokenPair>,
): ApiSuccessResponse<TokenPair> {
  const parsedData = tokenPairSchema.safeParse(response.data);
  if (!parsedData.success) {
    throw new ApiError("The server returned an unexpected response format.");
  }

  return {
    ...response,
    data: parsedData.data,
  };
}

function assertEmptyResponse(
  response: ApiSuccessResponse<Record<string, never>>,
): ApiSuccessResponse<Record<string, never>> {
  if (!emptyAuthResponseDataSchema.safeParse(response.data).success) {
    throw new ApiError("The server returned an unexpected response format.");
  }

  return response;
}

function assertProfileResponse(
  response: ApiSuccessResponse<Profile>,
): ApiSuccessResponse<Profile> {
  const parsedData = profileSchema.safeParse(response.data);
  if (!parsedData.success) {
    throw new ApiError("The server returned an unexpected response format.");
  }

  return {
    ...response,
    data: parsedData.data,
  };
}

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

  return assertEmptyResponse(response);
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

  return assertEmptyResponse(response);
}

/**
 * Authenticates a verified student with email and password.
 * Returns a strict `{ access, refresh }` token pair.
 */
export async function loginStudent(
  input: LoginRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<TokenPair>> {
  const payload = loginRequestSchema.parse(input);
  const response = await apiPost<TokenPair>(AUTH_ENDPOINTS.login, payload, options);
  return assertTokenPairResponse(response);
}

/**
 * Authenticates a student using a verified Google ID token.
 * Returns a strict `{ access, refresh }` token pair.
 */
export async function googleLogin(
  input: GoogleRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<TokenPair>> {
  const payload = googleRequestSchema.parse(input);
  const response = await apiPost<TokenPair>(AUTH_ENDPOINTS.google, payload, options);
  return assertTokenPairResponse(response);
}

/**
 * Rotates a student refresh token and returns a new `{ access, refresh }` pair.
 */
export async function refreshTokens(
  input: RefreshRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<TokenPair>> {
  const payload = refreshRequestSchema.parse(input);
  const response = await apiPost<TokenPair>(
    AUTH_ENDPOINTS.tokenRefresh,
    payload,
    options,
  );
  return assertTokenPairResponse(response);
}

/**
 * Revokes a supplied refresh token on the server.
 */
export async function logoutSession(
  input: RefreshRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Record<string, never>>> {
  const payload = refreshRequestSchema.parse(input);
  const response = await apiPost<Record<string, never>>(
    AUTH_ENDPOINTS.logout,
    payload,
    options,
  );

  return assertEmptyResponse(response);
}

/**
 * Requests a password reset code.
 * Backend returns a neutral acknowledgment regardless of account existence.
 */
export async function requestPasswordReset(
  input: EmailRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Record<string, never>>> {
  const payload = emailRequestSchema.parse(input);
  const response = await apiPost<Record<string, never>>(
    AUTH_ENDPOINTS.passwordResetRequest,
    payload,
    options,
  );

  return assertEmptyResponse(response);
}

/**
 * Resets a student password using a 6-character numeric OTP string.
 * Backend revokes all refresh tokens on success; student must sign in again.
 */
export async function confirmPasswordReset(
  input: PasswordResetConfirmRequest,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Record<string, never>>> {
  const payload = passwordResetConfirmRequestSchema.parse(input);
  const response = await apiPost<Record<string, never>>(
    AUTH_ENDPOINTS.passwordResetConfirm,
    payload,
    options,
  );

  return assertEmptyResponse(response);
}

/**
 * Changes the signed-in student's password.
 * Backend revokes all refresh tokens on success; caller must clear the local
 * session and prompt the student to sign in again.
 */
export async function changePassword(
  input: PasswordChangeRequest,
  accessToken: string,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Record<string, never>>> {
  const payload = passwordChangeRequestSchema.parse(input);
  const response = await apiPost<Record<string, never>>(
    AUTH_ENDPOINTS.passwordChange,
    payload,
    { ...options, accessToken },
  );

  return assertEmptyResponse(response);
}

/**
 * Retrieves the signed-in student's read-only profile fields and editable name.
 */
export async function getProfile(
  accessToken: string,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Profile>> {
  const response = await apiGet<Profile>(AUTH_ENDPOINTS.me, {
    ...options,
    accessToken,
  });

  return assertProfileResponse(response);
}

/**
 * Updates the signed-in student's `first_name` and/or `last_name` only.
 */
export async function updateProfile(
  input: ProfileUpdateRequest,
  accessToken: string,
  options?: { signal?: AbortSignal },
): Promise<ApiSuccessResponse<Profile>> {
  const payload = profileUpdateRequestSchema.parse(input);
  const response = await apiPatch<Profile>(AUTH_ENDPOINTS.me, payload, {
    ...options,
    accessToken,
  });

  return assertProfileResponse(response);
}
