import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password — K!LL!T",
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-10 sm:px-6 sm:py-16">
      <section className="w-full max-w-[440px] rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
        <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text">
          Forgot password
        </h1>
        <p className="mt-2 text-[15px] leading-[1.55] text-muted">
          Enter your email address to request a 6-digit password reset code.
        </p>

        <ForgotPasswordForm />
      </section>
    </div>
  );
}

