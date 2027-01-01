import type { Profile } from "@/features/auth/schemas";

export function getProfileDisplayName(
  profile: Pick<Profile, "first_name" | "last_name" | "email">,
): string {
  const fullName = [profile.first_name.trim(), profile.last_name.trim()]
    .filter(Boolean)
    .join(" ");

  return fullName || profile.email;
}

export function getProfileInitials(
  profile: Pick<Profile, "first_name" | "last_name">,
): string | null {
  const first = profile.first_name.trim().charAt(0);
  const last = profile.last_name.trim().charAt(0);
  const initials = `${first}${last}`.toUpperCase();

  return initials || null;
}

export function formatUserRole(role: Profile["role"]): string {
  if (role === "administrator") {
    return "Administrator";
  }
  return "Student";
}

