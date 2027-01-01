"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";

import type { ApiFieldErrors } from "@/lib/api-client";

import { confirmPasswordReset, requestPasswordReset } from "./api";
import { AuthField } from "./auth-field";
import {
  formatRateLimitMessage,
  formatWaitSeconds,
  mapAuthError,
  mapZodFieldErrors,
} from "./errors";
import {
  EMAIL_MAX_LENGTH,
  OTP_COOLDOWN_SECONDS,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  emailRequestSchema,
  passwordResetConfirmRequestSchema,
} from "./schemas";
import { useCooldown } from "./use-cooldown";

const NEUTRAL_RESEND_MESSAGE =
  "If the account can reset its password, a code will be sent.";

const CONFIRM_KNOWN_FIELDS = [
  "email",
  "otp",
  "new_password",
  "password_confirmation",
] as const;
const RESEND_KNOWN_FIELDS = ["email"] as const;

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialEmail = searchParams.get("email") ?? "";
  const sentOnRedirect = searchParams.get("sent") === "1";

  const resendCooldown = useCooldown(sentOnRedirect ? OTP_COOLDOWN_SECONDS : 0);
  const confirmCooldown = useCooldown(0);

  const submittingRef = useRef(false);
  const resendingRef = useRef(false);
  const resendSeqRef = useRef(0);
  const emailRef = useRef(initialEmail.trim().toLowerCase());
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [email, setEmail] = useState(initialEmail);
  const [resendCooldownEmail, setResendCooldownEmail] = useState<string | null>(
    sentOnRedirect && initialEmail ? initialEmail.trim().toLowerCase() : null,
  );
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isConfirmRateLimited, setIsConfirmRateLimited] = useState(false);
  const [isResendRateLimited, setIsResendRateLimited] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(
    sentOnRedirect ? NEUTRAL_RESEND_MESSAGE : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const normalizedCurrentEmail = email.trim().toLowerCase();
  const isResendCooldownForCurrentEmail =
    resendCooldown.isActive &&
    resendCooldownEmail !== null &&
    resendCooldownEmail === normalizedCurrentEmail;

  const rateLimitBanner =
    isConfirmRateLimited && confirmCooldown.isActive
      ? formatRateLimitMessage(
          confirmCooldown.remainingSeconds,
          "resetting your password again",
        )
      : isResendRateLimited && isResendCooldownForCurrentEmail
        ? `Please wait ${formatWaitSeconds(resendCooldown.remainingSeconds)} before requesting another code.`
        : null;
  const visibleErrorBanner = [rateLimitBanner, errorBanner]
    .filter(Boolean)
    .join(" ") || null;

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || resendingRef.current || confirmCooldown.isActive) return;

    setErrorBanner(null);
    setIsConfirmRateLimited(false);
    setNoticeBanner(null);

    const parsed = passwordResetConfirmRequestSchema.safeParse({
      email,
      otp,
      new_password: newPassword,
      password_confirmation: passwordConfirmation,
    });
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await confirmPasswordReset(parsed.data);
      if (mountedRef.current) {
        setOtp("");
        setNewPassword("");
        setPasswordConfirmation("");
        router.push("/login?reset=1");
      }
    } catch (error) {
      if (mountedRef.current) {
        const mapped = mapAuthError(error, CONFIRM_KNOWN_FIELDS);
        setFieldErrors(mapped.fieldErrors);
        if (mapped.isRateLimited && (mapped.retryAfterSeconds ?? 0) > 0) {
          setIsConfirmRateLimited(true);
          confirmCooldown.start(mapped.retryAfterSeconds ?? 0);
        } else {
          setIsConfirmRateLimited(false);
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

  async function handleResend() {
    if (submittingRef.current || resendingRef.current || isResendCooldownForCurrentEmail) return;

    setErrorBanner(null);
    setIsResendRateLimited(false);
    setNoticeBanner(null);

    const parsed = emailRequestSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    const requestSeq = ++resendSeqRef.current;
    const requestedEmail = parsed.data.email;
    setFieldErrors({});
    resendingRef.current = true;
    setIsResending(true);

    try {
      const response = await requestPasswordReset(parsed.data);
      const isStale =
        requestSeq !== resendSeqRef.current ||
        emailRef.current !== requestedEmail;
      if (mountedRef.current && !isStale) {
        setNoticeBanner(response.message || NEUTRAL_RESEND_MESSAGE);
        setResendCooldownEmail(requestedEmail);
        resendCooldown.start(OTP_COOLDOWN_SECONDS);
      }
    } catch (error) {
      const isStale =
        requestSeq !== resendSeqRef.current ||
        emailRef.current !== requestedEmail;
      if (mountedRef.current && !isStale) {
        const mapped = mapAuthError(error, RESEND_KNOWN_FIELDS);
        setFieldErrors(mapped.fieldErrors);
        if (mapped.isRateLimited && (mapped.retryAfterSeconds ?? 0) > 0) {
          setIsResendRateLimited(true);
          setResendCooldownEmail(requestedEmail);
          resendCooldown.start(mapped.retryAfterSeconds ?? 0);
        } else {
          setIsResendRateLimited(false);
          setErrorBanner(mapped.banner);
        }
      }
    } finally {
      resendingRef.current = false;
      if (mountedRef.current) {
        setIsResending(false);
      }
    }
  }

  return (
    <form onSubmit={handleConfirm} noValidate className="mt-6 flex flex-col gap-4">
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
          <p className={rateLimitBanner ? "kl-tabular" : undefined}>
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
          const nextValue = event.target.value;
          emailRef.current = nextValue.trim().toLowerCase();
          setEmail(nextValue);
          clearFieldError("email");
        }}
        error={fieldErrors.email}
      />

      <AuthField
        label="Reset code"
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
          const digitsOnly = event.target.value
            .replace(/\D/g, "")
            .slice(0, OTP_LENGTH);
          setOtp(digitsOnly);
          clearFieldError("otp");
        }}
        error={fieldErrors.otp}
      />

      <AuthField
        label="New password"
        name="new_password"
        autoComplete="new-password"
        passwordToggle
        maxLength={PASSWORD_MAX_LENGTH}
        hint="Use at least 8 characters."
        value={newPassword}
        onChange={(event) => {
          setNewPassword(event.target.value);
          clearFieldError("new_password");
        }}
        error={fieldErrors.new_password}
      />

      <AuthField
        label="Confirm new password"
        name="password_confirmation"
        autoComplete="new-password"
        passwordToggle
        maxLength={PASSWORD_MAX_LENGTH}
        value={passwordConfirmation}
        onChange={(event) => {
          setPasswordConfirmation(event.target.value);
          clearFieldError("password_confirmation");
        }}
        error={fieldErrors.password_confirmation}
      />

      <button
        type="submit"
        disabled={isSubmitting || isResending || confirmCooldown.isActive}
        className="mt-2 inline-flex min-h-[54px] w-full items-center justify-center rounded-btn bg-primary px-5 font-display text-[18px] font-bold leading-[1.3] text-on-primary kl-tabular transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isSubmitting
          ? "Resetting password…"
          : confirmCooldown.isActive
            ? `Try again in ${confirmCooldown.remainingSeconds}s`
            : "Reset password"}
      </button>

      <button
        type="button"
        onClick={handleResend}
        disabled={isSubmitting || isResending || isResendCooldownForCurrentEmail}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text kl-tabular transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isResending
          ? "Sending code…"
          : isResendCooldownForCurrentEmail
            ? `Resend code in ${resendCooldown.remainingSeconds}s`
            : "Resend reset code"}
      </button>

      <div className="mt-2 flex flex-col gap-1 border-t border-border pt-4 text-[14px] text-muted">
        <p>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Sign in
          </Link>
        </p>
        <p>
          Need a new reset link?{" "}
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Request another code
          </Link>
        </p>
      </div>
    </form>
  );
}

