import Link from "next/link";

import { BrandWordmark } from "@/components/brand-wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthHeaderActions } from "@/features/auth/auth-header-actions";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-bg">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:flex-nowrap sm:px-6">
        <Link
          href="/"
          aria-label="K!LL!T home"
          className="inline-flex min-h-11 items-center rounded-card px-1 transition-opacity duration-150 ease-out hover:opacity-80"
        >
          <BrandWordmark className="h-5 w-auto sm:h-6" />
        </Link>

        <nav
          aria-label="Primary"
          className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3"
        >
          <ThemeToggle />
          <AuthHeaderActions />
        </nav>
      </div>
    </header>
  );
}
