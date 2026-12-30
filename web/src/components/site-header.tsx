import Link from "next/link";

import { BrandWordmark } from "@/components/brand-wordmark";
import { ThemeToggle } from "@/components/theme-toggle";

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
        </nav>
      </div>
    </header>
  );
}

