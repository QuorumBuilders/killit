"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";

import type { ApiFieldErrors } from "@/lib/api-client";

import { AuthField } from "./auth-field";
import { useAuth } from "./auth-provider";
import { formatRateLimitMessage, mapLoginError, mapZodFieldErrors } from "./errors";
import { GoogleSignInButton } from "./google-sign-in-button";
import { getSafeRedirectPath } from "./redirects";
import {
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  loginRequestSchema,
} from "./schemas";
import { useCooldown } from "./use-cooldown";

const LOGIN_KNOWN_FIELDS = ["email", "password"] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const cooldown = useCooldown(0);
  const { start: startCooldown } = cooldown;

  const safeNextPath = getSafeRedirectPath(searchParams.get("next"), "/");
  const submittingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [isUnverified, setIsUnverified] = useState(false);
  const [hasRateLimitCooldown, setHasRateLimitCooldown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visibleBanner = hasRateLimitCooldown
    ? cooldown.isActive
      ? formatRateLimitMessage(cooldown.remainingSeconds, "signing in again")
      : null
    : banner;

  const normalizedEmail = email.trim().toLowerCase();
  const verifyHref = normalizedEmail
    ? `/verify-email?email=${encodeURIComponent(normalizedEmail)}`
    : "/verify-email";

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  const applyLoginFailure = useCallback(
    (error: unknown) => {
      const mapped = mapLoginError(error, LOGIN_KNOWN_FIELDS);
      setFieldErrors(mapped.fieldErrors);
      setBanner(mapped.banner);
      setIsUnverified(mapped.isUnverified);
      if (mapped.isRateLimited && (mapped.retryAfterSeconds ?? 0) > 0) {
        setHasRateLimitCooldown(true);
        startCooldown(mapped.retryAfterSeconds ?? 0);
      } else {
        setHasRateLimitCooldown(false);
      }
    },
    [startCooldown],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current || cooldown.isActive) return;

    auth.clearNotice();
    setBanner(null);
    setIsUnverified(false);
    setHasRateLimitCooldown(false);

    const parsed = loginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await auth.loginWithPassword(parsed.data);
      if (mountedRef.current) {
        setPassword("");
        router.push(safeNextPath);
      }
    } catch (error) {
      if (mountedRef.current) {
        applyLoginFailure(error);
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      if (submittingRef.current || cooldown.isActive) return;

      auth.clearNotice();
      setBanner(null);
      setIsUnverified(false);
      setHasRateLimitCooldown(false);
      setFieldErrors({});
      submittingRef.current = true;
      setIsSubmitting(true);

      try {
        await auth.loginWithGoogle({ id_token: idToken });
        if (mountedRef.current) {
          setPassword("");
          router.push(safeNextPath);
        }
      } catch (error) {
        if (mountedRef.current) {
          applyLoginFailure(error);
        }
      } finally {
        submittingRef.current = false;
        if (mountedRef.current) {
          setIsSubmitting(false);
        }
      }
    },
    [applyLoginFailure, auth, cooldown.isActive, router, safeNextPath],
  );

  const handleGoogleUnavailable = useCallback((message: string) => {
    setHasRateLimitCooldown(false);
    setBanner(message);
  }, []);

  if (auth.isAuthenticated) {
    return (
      <div className="mt-6 flex flex-col gap-4">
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
          <p>You are already signed in.</p>
        </div>

        <Link
          href={safeNextPath}
          className="inline-flex min-h-[54px] w-full items-center justify-center rounded-btn bg-primary px-5 font-display text-[18px] font-bold leading-[1.3] text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Continue
        </Link>

        <button
          type="button"
          onClick={() => {
            void auth.logout();
          }}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
      {auth.lastNotice ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2 rounded-card bg-peach px-4 py-3 text-[14px] leading-[1.5] text-text"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-primary-strong"
            strokeWidth={2}
            aria-hidden="true"
          />
          <p>{auth.lastNotice}</p>
        </div>
      ) : null}

      {visibleBanner ? (
        <div
          role="alert"
          className="rounded-card border border-error bg-error-tint px-4 py-3 text-[14px] leading-[1.5] text-text"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-error"
              strokeWidth={2}
              aria-hidden="true"
            />
            <div className="flex flex-col gap-2">
              <p
                className={
                  hasRateLimitCooldown && cooldown.isActive ? "kl-tabular" : undefined
                }
              >
                {visibleBanner}
              </p>
              {isUnverified ? (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold">
                  <Link
                    href={verifyHref}
                    className="inline-flex min-h-11 items-center text-text underline hover:text-muted"
                  >
                    Verify your email
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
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
        label="Password"
        name="password"
        autoComplete="current-password"
        passwordToggle
        maxLength={PASSWORD_MAX_LENGTH}
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearFieldError("password");
        }}
        error={fieldErrors.password}
      />

      <div className="-mt-2 flex justify-end">
        <Link
          href="/forgot-password"
          className="inline-flex min-h-11 items-center text-[13px] font-semibold text-text underline hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          Forgot password?
        </Link>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || cooldown.isActive}
        className="mt-2 inline-flex min-h-[54px] w-full items-center justify-center rounded-btn bg-primary px-5 font-display text-[18px] font-bold leading-[1.3] text-on-primary kl-tabular transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isSubmitting
          ? "Signing in…"
          : cooldown.isActive
            ? `Try again in ${cooldown.remainingSeconds}s`
            : "Sign in"}
      </button>

      <GoogleSignInButton
        disabled={isSubmitting || cooldown.isActive}
        onCredential={handleGoogleCredential}
        onUnavailable={handleGoogleUnavailable}
      />

      <div className="mt-2 flex flex-col gap-1 border-t border-border pt-4 text-[14px] text-muted">
        <p>
          New to K!LL!T?{" "}
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Create an account
          </Link>
        </p>
        <p>
          Need to verify your email?{" "}
          <Link
            href={verifyHref}
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Enter your 6-digit code
          </Link>
        </p>
      </div>
    </form>
  );
}
