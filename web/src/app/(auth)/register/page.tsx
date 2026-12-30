import type { Metadata } from "next";

import { RegisterForm } from "@/features/auth/register-form";

export const metadata: Metadata = {
  title: "Create account — K!LL!T",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-10 sm:px-6 sm:py-16">
      <section className="w-full max-w-[460px] rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
        <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text">
          Create your account
        </h1>
        <p className="mt-2 text-[15px] leading-[1.55] text-muted">
          You will verify your email with a 6-digit code before signing in.
        </p>

        <RegisterForm />
      </section>
    </div>
  );
}
