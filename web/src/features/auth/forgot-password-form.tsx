"use client";

import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";

import type { ApiFieldErrors } from "@/lib/api-client";

import { requestPasswordReset } from "./api";
import { AuthField } from "./auth-field";
import {
  formatRateLimitMessage,
  mapAuthError,
  mapZodFieldErrors,
} from "./errors";
import { EMAIL_MAX_LENGTH, emailRequestSchema } from "./schemas";
import { useCooldown } from "./use-cooldown";

const NEUTRAL_RESET_MESSAGE =
  "If the account can reset its password, a code will be sent.";

const REQUEST_KNOWN_FIELDS = ["email"] as const;

export function ForgotPasswordForm() {
  const cooldown = useCooldown(0);
  const submittingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);
  const [hasRateLimitCooldown, setHasRateLimitCooldown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visibleErrorBanner = hasRateLimitCooldown
    ? cooldown.isActive
      ? formatRateLimitMessage(
          cooldown.remainingSeconds,
          "requesting another reset code",
        )
      : null
    : errorBanner;

  const resetHref = submittedEmail
    ? `/reset-password?email=${encodeURIComponent(submittedEmail)}&sent=1`
    : "/reset-password";

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || cooldown.isActive) return;

    setErrorBanner(null);
    setHasRateLimitCooldown(false);
    setNoticeBanner(null);

    const parsed = emailRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await requestPasswordReset(parsed.data);
      if (mountedRef.current) {
        setSubmittedEmail(parsed.data.email);
        setNoticeBanner(response.message || NEUTRAL_RESET_MESSAGE);
      }
    } catch (error) {
      if (mountedRef.current) {
        const mapped = mapAuthError(error, REQUEST_KNOWN_FIELDS);
        setFieldErrors(mapped.fieldErrors);
        if (mapped.isRateLimited && (mapped.retryAfterSeconds ?? 0) > 0) {
          setHasRateLimitCooldown(true);
          cooldown.start(mapped.retryAfterSeconds ?? 0);
        } else {
          setHasRateLimitCooldown(false);
          setErrorBanner(mapped.banner);
        }
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
      {noticeBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-3 rounded-card bg-success-tint px-4 py-3 text-[14px] leading-[1.5] text-text"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-success"
              strokeWidth={2}
              aria-hidden="true"
            />
            <p>{noticeBanner}</p>
          </div>
          <Link
            href={resetHref}
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-[14px] font-semibold text-text underline hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            <span>Enter your 6-digit code</span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {visibleErrorBanner ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-card border border-error bg-error-tint px-4 py-3 text-[14px] leading-[1.5] text-text"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p className={hasRateLimitCooldown && cooldown.isActive ? "kl-tabular" : undefined}>
            {visibleErrorBanner}
          </p>
        </div>
      ) : null}

      <AuthField
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={EMAIL_MAX_LENGTH}
        placeholder="you@university.edu"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
          clearFieldError("email");
        }}
        error={fieldErrors.email}
      />

      <button
        type="submit"
        disabled={isSubmitting || cooldown.isActive}
        className="mt-2 inline-flex min-h-[54px] w-full items-center justify-center rounded-btn bg-primary px-5 font-display text-[18px] font-bold leading-[1.3] text-on-primary kl-tabular transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isSubmitting
          ? "Sending code…"
          : cooldown.isActive
            ? `Try again in ${cooldown.remainingSeconds}s`
            : "Send reset code"}
      </button>

      <div className="mt-2 flex flex-col gap-1 border-t border-border pt-4 text-[14px] text-muted">
        <p>
          Already have a code?{" "}
          <Link
            href={resetHref}
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Reset your password
          </Link>
        </p>
        <p>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </form>
  );
}

