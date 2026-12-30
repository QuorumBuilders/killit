import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-bg">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-6 text-[13px] font-medium text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>K!LL!T exam preparation · In active development</p>
        <div className="flex items-center gap-5">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center text-muted transition-colors duration-150 ease-out hover:text-text"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center text-muted transition-colors duration-150 ease-out hover:text-text"
          >
            Get started
          </Link>
        </div>
      </div>
    </footer>
  );
}

