import { z } from "zod";

import { apiClient } from "@/services/api-client";
import { ApiError } from "@/services/api-error";

const profileResponse = z.object({
  success: z.literal(true),
  message: z.string(),
  data: z.object({
    id: z.string(), email: z.string(), first_name: z.string(), last_name: z.string(),
    role: z.string(), is_email_verified: z.boolean(),
  }),
});
export type Profile = z.infer<typeof profileResponse>["data"];
export const profileNames = z.object({
  first_name: z.string().trim().max(150, "Use at most 150 characters."),
  last_name: z.string().trim().max(150, "Use at most 150 characters."),
});
export type ProfileNames = z.infer<typeof profileNames>;

type Access = (rejectedToken?: string) => Promise<string | null>;

async function profileRequest(getAccess: Access, names?: ProfileNames, signal?: AbortSignal): Promise<Profile> {
  const send = async (access: string | null) => {
    if (!access) throw new ApiError("Your session ended. Log in again.");
    const response = await apiClient.request<unknown>({
      url: "v1/auth/me/", method: names ? "PATCH" : "GET", data: names, signal,
      headers: { Authorization: `Bearer ${access}` },
    });
    const parsed = profileResponse.safeParse(response.data);
    if (!parsed.success) throw new ApiError("The server returned an incomplete profile. Please try again.");
    return parsed.data.data;
  };

  const access = await getAccess();
  try {
    return await send(access);
  } catch (error) {
    if (!access || signal?.aborted || !(error instanceof ApiError && error.status === 401)) throw error;
    return send(await getAccess(access));
  }
}

export const profileApi = {
  get: (getAccess: Access, signal: AbortSignal) => profileRequest(getAccess, undefined, signal),
  update: (getAccess: Access, names: ProfileNames) => profileRequest(getAccess, names),
};
