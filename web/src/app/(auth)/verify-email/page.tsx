import type { Metadata } from "next";
import { Suspense } from "react";

import { VerifyEmailForm } from "@/features/auth/verify-email-form";

export const metadata: Metadata = {
  title: "Verify email — K!LL!T",
};

function VerifyEmailFallback() {
  return (
    <div className="mt-6 flex flex-col gap-4" aria-busy="true">
      <div className="h-[52px] rounded-card bg-sunken" />
      <div className="h-[52px] rounded-card bg-sunken" />
      <div className="h-[54px] rounded-btn bg-sunken" />
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-10 sm:px-6 sm:py-16">
      <section className="w-full max-w-[460px] rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
        <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text">
          Verify your email
        </h1>
        <p className="mt-2 text-[15px] leading-[1.55] text-muted">
          Enter the 6-digit code sent to your inbox to activate your account.
        </p>

        <Suspense fallback={<VerifyEmailFallback />}>
          <VerifyEmailForm />
        </Suspense>
      </section>
    </div>
  );
}

