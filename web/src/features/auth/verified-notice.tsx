"use client";

import { CheckCircle2 } from "lucide-react";
import { useSearchParams } from "next/navigation";

export function VerifiedNotice() {
  const searchParams = useSearchParams();
  const isVerified = searchParams.get("verified") === "1";
  const isReset = searchParams.get("reset") === "1";

  if (!isVerified && !isReset) return null;

  const message = isReset
    ? "Password reset. Sign in with your new password to continue."
    : "Email verified. Sign in to continue.";

  return (
    <div
      role="status"
      aria-live="polite"
      className="mt-5 flex items-start gap-2 rounded-card bg-success-tint px-4 py-3 text-[14px] leading-[1.5] text-text"
    >
      <CheckCircle2
        className="mt-0.5 h-4 w-4 shrink-0 text-success"
        strokeWidth={2}
        aria-hidden="true"
      />
      <p>{message}</p>
    </div>
  );
}
