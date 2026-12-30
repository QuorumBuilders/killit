"use client";

import { CheckCircle2 } from "lucide-react";
import { useSearchParams } from "next/navigation";

export function VerifiedNotice() {
  const searchParams = useSearchParams();
  if (searchParams.get("verified") !== "1") return null;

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
      <p>Email verified. You can sign in once login is enabled in the next release.</p>
    </div>
  );
}

