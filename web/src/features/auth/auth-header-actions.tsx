"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "./auth-provider";

export function AuthHeaderActions() {
  const auth = useAuth();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    // Local session clears synchronously inside `logout()`, so we can leave
    // the current route immediately while remote revocation settles.
    const revocationPromise = auth.logout();
    router.push("/login");
    try {
      await revocationPromise;
    } finally {
      setIsSigningOut(false);
    }
  }

  if (auth.isAuthenticated) {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            void handleSignOut();
          }}
          disabled={isSigningOut}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{isSigningOut ? "Signing out…" : "Sign out"}</span>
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
