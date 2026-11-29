import { z } from "zod";

import { apiClient } from "@/services/api-client";
import { ApiError } from "@/services/api-error";
import type { EmailRequest, LoginRequest, RegistrationRequest, ResetRequest, VerifyRequest } from "./forms";
import { tokenPairSchema } from "./tokens";

const messageResponse = z.object({ success: z.literal(true), message: z.string(), data: z.object({}) });
const registrationResponse = messageResponse.extend({ data: z.object({ verification_required: z.literal(true) }) });
const tokenResponse = messageResponse.extend({ data: tokenPairSchema });

async function post<Schema extends z.ZodType>(path: string, body: object, schema: Schema): Promise<z.output<Schema>> {
  const response = await apiClient.post<unknown>(`v1/auth/${path}/`, body);
  const parsed = schema.safeParse(response.data);
  if (!parsed.success) throw new ApiError("The server returned an incomplete response. Please try again.");
  return parsed.data;
}

export const authApi = {
  login: ({ email, password }: LoginRequest) => post("login", { email, password }, tokenResponse),
  register: ({ first_name, last_name, email, password, password_confirmation }: RegistrationRequest) =>
    post("register", { first_name, last_name, email, password, password_confirmation }, registrationResponse),
  verify: ({ email, otp }: VerifyRequest) => post("verify-email", { email, otp }, messageResponse),
  resend: ({ email }: EmailRequest) => post("resend-verification", { email }, messageResponse),
  requestReset: ({ email }: EmailRequest) => post("password-reset/request", { email }, messageResponse),
  confirmReset: ({ email, otp, new_password, password_confirmation }: ResetRequest) =>
    post("password-reset/confirm", { email, otp, new_password, password_confirmation }, messageResponse),
  refresh: (refresh: string) => post("token/refresh", { refresh }, tokenResponse),
  logout: (refresh: string) => post("logout", { refresh }, messageResponse),
};
