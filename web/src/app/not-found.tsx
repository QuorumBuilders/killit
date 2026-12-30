import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-6xl justify-center px-5 py-16 sm:px-6 sm:py-24">
      <section className="w-full max-w-md rounded-card bg-peach p-6 sm:p-8">
        <h1 className="font-display text-[26px] leading-[1.2] font-bold tracking-[-0.02em] text-text">
          Page not found
        </h1>
        <p className="mt-3 text-[15px] leading-[1.6] text-text/80">
          That page does not exist or has not been built yet.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-btn bg-primary-strong px-5 font-display text-[15px] font-bold text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </section>
    </div>
  );
}

