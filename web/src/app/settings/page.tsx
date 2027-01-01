import type { Metadata } from "next";

import { RequireAuth } from "@/features/auth/require-auth";
import { ProfileSettingsPanel } from "@/features/profile/profile-settings-panel";

export const metadata: Metadata = {
  title: "Account settings — K!LL!T",
};

export default function SettingsPage() {
  return (
    <RequireAuth>
      <div className="mx-auto w-full max-w-[680px] px-5 py-10 sm:px-6 sm:py-14">
        <header className="mb-6 sm:mb-8">
          <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text sm:text-[32px]">
            Account settings
          </h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-muted">
            Review your verified account details, update your name, or change
            your password.
          </p>
        </header>

        <ProfileSettingsPanel />
      </div>
    </RequireAuth>
  );
}

