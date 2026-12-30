"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { useAuth } from "./auth-provider";
import { getSafeRedirectPath } from "./redirects";

type RequireAuthProps = {
  children: ReactNode;
};

/**
 * Client-side route guard for protected sections.
 * Redirects unauthenticated visitors to `/login?next=<safePath>` without
 * flashing protected content. Server-side authorization remains enforced by
 * the `/api/v1/` backend on every protected request.
 */
export function RequireAuth({ children }: RequireAuthProps) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const safeNext = getSafeRedirectPath(pathname, "/");
  const loginHref =
    safeNext !== "/"
      ? `/login?next=${encodeURIComponent(safeNext)}`
      : "/login";

  useEffect(() => {
    if (!auth.isAuthenticated) {
      router.replace(loginHref);
    }
  }, [auth.isAuthenticated, loginHref, router]);

  if (!auth.isAuthenticated) {
    return (
      <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-14 sm:px-6 sm:py-20">
        <section
          role="status"
          aria-live="polite"
          className="w-full max-w-[440px] rounded-card border border-border bg-surface p-6 shadow-card sm:p-8"
        >
          <h1 className="font-display text-[22px] leading-[1.25] font-bold text-text">
            Sign in required
          </h1>
          <p className="mt-2 text-[15px] leading-[1.55] text-muted">
            Redirecting you to sign in…
          </p>
          <Link
            href={loginHref}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken"
          >
            Go to sign in
          </Link>
        </section>
      </div>
    );
  }

  return <>{children}</>;
}
