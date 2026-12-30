import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  Clock,
  Terminal,
  TrendingUp,
  X,
} from "lucide-react";
import Link from "next/link";

const PREVIEW_OPTIONS = [
  { letter: "A.", label: "Web page rendering", state: "default" },
  { letter: "B.", label: "Resource management", state: "selected" },
  { letter: "C.", label: "Code compilation", state: "incorrect" },
  { letter: "D.", label: "Network routing", state: "default" },
] as const;

const CAPABILITIES = [
  {
    title: "Structured learning resources",
    description:
      "Course-organized notes and exam-ready references designed for steady revision without clutter.",
    status: "Planned",
    Icon: BookOpen,
  },
  {
    title: "CBT simulations",
    description:
      "One question at a time, a calm tabular timer, and immediate feedback tied back to the topic.",
    status: "Planned",
    Icon: ClipboardCheck,
  },
  {
    title: "Progress tracking",
    description:
      "Attempt history and quiet streak tracking so you can focus revision on weak topics first.",
    status: "Planned",
    Icon: TrendingUp,
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-6 sm:py-16 lg:py-20">
      <section className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-6">
          <h1 className="font-display text-[34px] leading-[1.14] font-bold tracking-[-0.025em] text-text sm:text-[44px]">
            Prepare with focus. Walk in ready.
          </h1>
          <p className="mt-5 max-w-[54ch] text-[16px] leading-[1.6] text-muted sm:text-[17px]">
            Killit brings structured study materials, timed CBT practice, and
            clear progress tracking into one calm workspace for university and
            pre-university exams.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="group inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-btn bg-primary px-7 font-display text-[19px] leading-6 font-bold text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed sm:w-auto"
            >
              <span>Get started</span>
              <ArrowRight
                className="h-5 w-5 shrink-0 transition-transform duration-150 ease-out group-hover:translate-x-1"
                strokeWidth={2}
                aria-hidden="true"
              />
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[54px] w-full items-center justify-center rounded-btn border border-border bg-surface px-6 text-[16px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken sm:w-auto"
            >
              Sign in
            </Link>
          </div>

          <p className="mt-5 max-w-[54ch] text-[13px] leading-[1.5] font-medium text-muted">
            Student authentication runs on API v1. Course, CBT, and progress
            modules are under active development.
          </p>
        </div>

        <aside
          aria-label="Static preview of the planned CBT question layout"
          className="lg:col-span-6"
        >
          <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
              <p className="font-display text-[14px] font-semibold text-text">
                CSC 305 · Question 7 of 20
              </p>
              <div className="inline-flex items-center gap-1.5 rounded-pill bg-sunken px-3 py-1 font-mono text-[13px] font-medium text-text kl-tabular">
                <Clock
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span>12:45</span>
              </div>
            </div>

            <div
              className="h-1 w-full overflow-hidden rounded-pill bg-sunken"
              aria-hidden="true"
            >
              <div className="h-full w-[35%] rounded-pill bg-primary" />
            </div>

            <p className="mt-5 font-display text-[19px] leading-[1.35] font-semibold text-text sm:text-[21px]">
              Which of the following is a primary function of an operating
              system?
            </p>

            <ul className="mt-4 space-y-2.5" aria-label="Sample answer choices">
              {PREVIEW_OPTIONS.map((option) => {
                const isSelected = option.state === "selected";
                const isIncorrect = option.state === "incorrect";
                return (
                  <li
                    key={option.letter}
                    className={[
                      "flex min-h-[52px] items-center justify-between gap-3 rounded-card border px-4 py-2 text-[16px] leading-6",
                      isSelected
                        ? "border-primary bg-primary font-bold text-on-primary"
                        : "border-border bg-surface font-semibold text-text",
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-2.5">
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0"
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                      )}
                      <span className="kl-tabular">{option.letter}</span>
                      <span>{option.label}</span>
                    </span>
                    {isIncorrect && (
                      <span
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-pill bg-error-tint text-error"
                        aria-label="Marked incorrect"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-card bg-success-tint px-4 py-3 text-[14px] font-medium text-text">
              <span className="inline-flex items-center gap-2">
                <Check
                  className="h-4 w-4 shrink-0 text-success"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
                <span>Correct!</span>
              </span>
              <span className="text-[13px] text-muted">
                Static UI preview · sample question
              </span>
            </div>
          </div>
        </aside>
      </section>

      <section
        aria-labelledby="roadmap-heading"
        className="mt-20 border-t border-border pt-12 sm:mt-24 sm:pt-14"
      >
        <div className="max-w-xl">
          <h2
            id="roadmap-heading"
            className="font-display text-[24px] leading-[1.25] font-bold tracking-[-0.02em] text-text sm:text-[26px]"
          >
            What is being built next
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-muted">
            These study modules are planned previews and do not yet display live
            learner data.
          </p>
        </div>

        <ul className="mt-8 divide-y divide-border border-y border-border">
          {CAPABILITIES.map(({ title, description, status, Icon }) => (
            <li
              key={title}
              className="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <div className="flex items-start gap-4">
                <Icon
                  className="mt-0.5 h-5 w-5 shrink-0 text-text"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-display text-[18px] leading-[1.35] font-semibold text-text">
                    {title}
                  </h3>
                  <p className="mt-1 max-w-[60ch] text-[15px] leading-[1.55] text-muted">
                    {description}
                  </p>
                </div>
              </div>

              <span className="inline-flex w-fit shrink-0 items-center rounded-pill bg-sunken px-3 py-1 text-[13px] font-medium text-muted sm:self-center">
                {status}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="tech-track-heading"
        className="mt-16 grid items-center gap-8 sm:mt-20 lg:grid-cols-12"
      >
        <div className="lg:col-span-5">
          <h2
            id="tech-track-heading"
            className="font-display text-[22px] leading-[1.3] font-bold tracking-[-0.02em] text-text sm:text-[24px]"
          >
            Built for technical courses too
          </h2>
          <p className="mt-3 max-w-[46ch] text-[16px] leading-[1.6] text-muted">
            Future computing and engineering tracks pair distraction-free reading
            with crisp monospaced code blocks and worked command examples.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="overflow-x-auto rounded-card border border-terminal-border bg-terminal-bg p-5 font-mono text-[13px] leading-[1.7] text-terminal-text sm:text-[14px]">
            <div className="mb-3 flex items-center gap-2 text-[12px] text-terminal-text/75">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-info" strokeWidth={2} aria-hidden="true" />
              <span>sample session preview</span>
            </div>
            <p className="whitespace-nowrap">
              <span className="text-info">$</span> killit practice --course CSC-305
            </p>
            <p className="whitespace-nowrap">
              <span className="text-success">[✓]</span> loaded 20 questions ·{" "}
              <span className="kl-tabular">30:00</span> target
            </p>
            <p className="whitespace-nowrap text-terminal-text/80">
              topics: scheduling, deadlocks, memory
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
