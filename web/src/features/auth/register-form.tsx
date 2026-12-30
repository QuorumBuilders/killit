"use client";

import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import type { ApiFieldErrors } from "@/lib/api-client";

import { registerStudent } from "./api";
import { AuthField } from "./auth-field";
import { formatRateLimitMessage, mapAuthError, mapZodFieldErrors } from "./errors";
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  registrationRequestSchema,
} from "./schemas";
import { useCooldown } from "./use-cooldown";

const REGISTER_KNOWN_FIELDS = [
  "first_name",
  "last_name",
  "email",
  "password",
  "password_confirmation",
] as const;

export function RegisterForm() {
  const router = useRouter();
  const cooldown = useCooldown(0);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");

  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visibleBanner = isRateLimited
    ? cooldown.isActive
      ? formatRateLimitMessage(cooldown.remainingSeconds)
      : null
    : banner;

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
    if (isSubmitting || cooldown.isActive) return;

    setBanner(null);
    setIsConflict(false);
    setIsRateLimited(false);

    const candidate = {
      email,
      password,
      password_confirmation: passwordConfirmation,
      ...(firstName.trim() ? { first_name: firstName } : {}),
      ...(lastName.trim() ? { last_name: lastName } : {}),
    };

    const parsed = registrationRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await registerStudent(parsed.data);
      const params = new URLSearchParams({
        email: parsed.data.email,
        sent: "1",
      });
      router.push(`/verify-email?${params.toString()}`);
    } catch (error) {
      const mapped = mapAuthError(error, REGISTER_KNOWN_FIELDS);
      setFieldErrors(mapped.fieldErrors);
      setBanner(mapped.banner);
      setIsConflict(mapped.isConflict);
      if (mapped.isRateLimited) {
        setIsRateLimited(true);
        cooldown.start(mapped.retryAfterSeconds ?? 0);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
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
              <p className={isRateLimited && cooldown.isActive ? "kl-tabular" : undefined}>
                {visibleBanner}
              </p>
              {isConflict ? (
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13px] font-semibold">
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center text-text underline hover:text-muted"
                  >
                    Sign in instead
                  </Link>
                  <Link
                    href={
                      email.trim()
                        ? `/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`
                        : "/verify-email"
                    }
                    className="inline-flex min-h-11 items-center text-text underline hover:text-muted"
                  >
                    Verify this email
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AuthField
          label="First name"
          name="first_name"
          autoComplete="given-name"
          optional
          maxLength={NAME_MAX_LENGTH}
          value={firstName}
          onChange={(event) => {
            setFirstName(event.target.value);
            clearFieldError("first_name");
          }}
          error={fieldErrors.first_name}
        />
        <AuthField
          label="Last name"
          name="last_name"
          autoComplete="family-name"
          optional
          maxLength={NAME_MAX_LENGTH}
          value={lastName}
          onChange={(event) => {
            setLastName(event.target.value);
            clearFieldError("last_name");
          }}
          error={fieldErrors.last_name}
        />
      </div>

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
        autoComplete="new-password"
        passwordToggle
        maxLength={PASSWORD_MAX_LENGTH}
        hint="At least 8 characters. Avoid common words or numbers only."
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          clearFieldError("password");
        }}
        error={fieldErrors.password}
      />

      <AuthField
        label="Confirm password"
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
        disabled={isSubmitting || cooldown.isActive}
        className="mt-2 inline-flex min-h-[54px] w-full items-center justify-center rounded-btn bg-primary px-5 font-display text-[18px] font-bold leading-[1.3] text-on-primary kl-tabular transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled"
      >
        {isSubmitting
          ? "Creating account…"
          : cooldown.isActive
            ? `Try again in ${cooldown.remainingSeconds}s`
            : "Create account"}
      </button>

      <div className="mt-2 flex flex-col gap-1 border-t border-border pt-4 text-[14px] text-muted">
        <p>
          Already have an account?{" "}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Sign in
          </Link>
        </p>
        <p>
          Need to finish verifying?{" "}
          <Link
            href="/verify-email"
            className="inline-flex min-h-11 items-center font-semibold text-text underline hover:text-muted"
          >
            Enter your 6-digit code
          </Link>
        </p>
      </div>
    </form>
  );
}
