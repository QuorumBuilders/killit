import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/features/auth/login-form";
import { VerifiedNotice } from "@/features/auth/verified-notice";

export const metadata: Metadata = {
  title: "Sign in — K!LL!T",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-10 sm:px-6 sm:py-16">
      <section className="w-full max-w-[440px] rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
        <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text">
          Sign in
        </h1>
        <p className="mt-2 text-[15px] leading-[1.55] text-muted">
          Sign in with your verified student account to continue.
        </p>

        <Suspense fallback={null}>
          <VerifiedNotice />
        </Suspense>

        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </section>
    </div>
  );
}
