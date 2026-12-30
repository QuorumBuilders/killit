import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { VerifiedNotice } from "@/features/auth/verified-notice";

export const metadata: Metadata = {
  title: "Sign in — K!LL!T",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-14 sm:px-6 sm:py-20">
      <section className="w-full max-w-[440px] rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
        <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text">
          Sign in
        </h1>
        <p className="mt-3 text-[15px] leading-[1.6] text-muted">
          The browser sign-in form will connect to{" "}
          <code className="rounded bg-sunken px-1.5 py-0.5 font-mono text-[13px] text-text">
            /api/v1/auth/login/
          </code>{" "}
          in Phase 2.
        </p>

        <Suspense fallback={null}>
          <VerifiedNotice />
        </Suspense>

        <div className="mt-6 rounded-card bg-peach px-4 py-3 text-[14px] leading-[1.5] text-text">
          This route is a scaffold placeholder. No credentials are submitted or
          stored yet.
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center justify-center rounded-btn bg-primary-strong px-5 font-display text-[15px] font-bold text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed"
          >
            Go to registration preview
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-btn border border-border bg-surface px-5 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

