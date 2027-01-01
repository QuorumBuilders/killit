"use client";

import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "./auth-provider";

export function AuthHeaderActions() {
  const auth = useAuth();
  const router = useRouter();

  function handleSignOut() {
    // Local session clears synchronously inside `logout()`, so navigate immediately
    // while remote revocation settles in the background.
    void auth.logout();
    router.push("/login");
  }

  if (auth.isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/settings"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-btn border border-border bg-surface px-3 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:px-4"
        >
          <Settings className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Settings</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-btn border border-border bg-surface px-3 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring sm:px-4"
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="inline-flex min-h-11 items-center justify-center rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken"
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className="inline-flex min-h-11 items-center justify-center rounded-btn bg-primary-strong px-4 font-display text-[14px] font-bold text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed"
      >
        Get started
      </Link>
    </div>
  );
}
