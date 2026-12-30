"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";

import type { ApiFieldErrors } from "@/lib/api-client";

import { resendVerification, verifyEmail } from "./api";
import { AuthField } from "./auth-field";
import { mapAuthError, mapZodFieldErrors } from "./errors";
import {
  EMAIL_MAX_LENGTH,
  OTP_COOLDOWN_SECONDS,
  OTP_LENGTH,
  emailRequestSchema,
  verifyEmailRequestSchema,
} from "./schemas";
import { useCooldown } from "./use-cooldown";

const NEUTRAL_RESEND_FALLBACK =
  "If verification is pending, a code will be sent.";

export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialEmail = searchParams.get("email") ?? "";
  const sentOnRedirect = searchParams.get("sent") === "1";

  const resendCooldown = useCooldown(sentOnRedirect ? OTP_COOLDOWN_SECONDS : 0);
  const verifyCooldown = useCooldown(0);

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [rateLimitSource, setRateLimitSource] = useState<"verify" | "resend" | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(
    sentOnRedirect
      ? "Account created. Check your email for a 6-digit verification code."
      : null,
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const activeRateLimitBanner =
    rateLimitSource === "verify" && verifyCooldown.isActive
      ? `Too many verification attempts. Please wait ${verifyCooldown.remainingSeconds} ${verifyCooldown.remainingSeconds === 1 ? "second" : "seconds"} before trying again.`
      : rateLimitSource === "resend" && resendCooldown.isActive
        ? `Please wait ${resendCooldown.remainingSeconds} ${resendCooldown.remainingSeconds === 1 ? "second" : "seconds"} before requesting another code.`
        : null;
  const visibleErrorBanner = activeRateLimitBanner ?? (rateLimitSource ? null : errorBanner);

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isVerifying || verifyCooldown.isActive) return;

    setErrorBanner(null);
    setRateLimitSource(null);
    setNoticeBanner(null);

    const parsed = verifyEmailRequestSchema.safeParse({ email, otp });
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setIsVerifying(true);

    try {
      await verifyEmail(parsed.data);
      router.push("/login?verified=1");
    } catch (error) {
      const mapped = mapAuthError(error);
      setFieldErrors(mapped.fieldErrors);
      setErrorBanner(mapped.banner);
      if (mapped.retryAfterSeconds) {
        setRateLimitSource("verify");
        verifyCooldown.start(mapped.retryAfterSeconds);
      }
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    if (isResending || resendCooldown.isActive) return;

    setErrorBanner(null);
    setRateLimitSource(null);
    setNoticeBanner(null);

    const parsed = emailRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setIsResending(true);

    try {
      const response = await resendVerification(parsed.data);
      setNoticeBanner(response.message || NEUTRAL_RESEND_FALLBACK);
      resendCooldown.start(OTP_COOLDOWN_SECONDS);
    } catch (error) {
      const mapped = mapAuthError(error);
      setFieldErrors(mapped.fieldErrors);
      setErrorBanner(mapped.banner);
      if (mapped.retryAfterSeconds) {
        setRateLimitSource("resend");
        resendCooldown.start(mapped.retryAfterSeconds);
      }
    } finally {
      setIsResending(false);
    }
  }

  return (
    <form onSubmit={handleVerify} noValidate className="mt-6 flex flex-col gap-4">
      {noticeBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-card bg-success-tint px-4 py-3 text-[14px] leading-[1.5] text-text"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-success"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{noticeBanner}</p>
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
          <p className={activeRateLimitBanner ? "kl-tabular" : undefined}>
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

      <AuthField
        label="Verification code"
        name="otp"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={OTP_LENGTH}
        placeholder="000000"
        hint="Enter the 6-digit code from your email. Leading zeros are kept."
        className="font-mono text-[22px] tracking-[0.35em] kl-tabular"
        value={otp}
        onChange={(event) => {
          const digitsOnly = event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH);
          setOtp(digitsOnly);
          clearFieldError("otp");
        }}
        error={fieldErrors.otp}
      />

      <button
        type="submit"
        disabled={isVerifying || verifyCooldown.isActive}
        className="mt-2 inline-flex min-h-[54px] w-full items-center justify-center rounded-btn bg-primary px-5 font-display text-[18px] font-bold leading-[1.3] text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isVerifying
          ? "Verifying…"
          : verifyCooldown.isActive
            ? `Try again in ${verifyCooldown.remainingSeconds}s`
            : "Verify email"}
      </button>

      <button
        type="button"
        onClick={handleResend}
        disabled={isResending || resendCooldown.isActive}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text kl-tabular transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isResending
          ? "Sending code…"
          : resendCooldown.isActive
            ? `Resend code in ${resendCooldown.remainingSeconds}s`
            : "Resend verification code"}
      </button>

      <div className="mt-2 flex flex-col gap-1 border-t border-border pt-4 text-[14px] text-muted">
        <p>
          Already verified?{" "}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Sign in
          </Link>
        </p>
        <p>
          Wrong email address?{" "}
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Create a new account
          </Link>
        </p>
      </div>
    </form>
  );
}
