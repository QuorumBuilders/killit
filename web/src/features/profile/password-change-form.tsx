"use client";

import { AlertCircle } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { AuthField } from "@/features/auth/auth-field";
import { useAuth } from "@/features/auth/auth-provider";
import {
  formatRateLimitMessage,
  mapAuthError,
  mapZodFieldErrors,
} from "@/features/auth/errors";
import {
  PASSWORD_MAX_LENGTH,
  passwordChangeRequestSchema,
} from "@/features/auth/schemas";
import { useCooldown } from "@/features/auth/use-cooldown";
import { ApiError, type ApiFieldErrors } from "@/lib/api-client";

import { changePassword } from "@/features/auth/api";

const PASSWORD_CHANGE_KNOWN_FIELDS = [
  "current_password",
  "new_password",
  "password_confirmation",
] as const;

export const PASSWORD_CHANGED_NOTICE =
  "Password changed. Sign in with your new password to continue.";

export function PasswordChangeForm() {
  const auth = useAuth();
  const cooldown = useCooldown(0);
  const submittingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [hasRateLimitCooldown, setHasRateLimitCooldown] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const visibleErrorBanner = hasRateLimitCooldown
    ? cooldown.isActive
      ? formatRateLimitMessage(
          cooldown.remainingSeconds,
          "changing your password again",
        )
      : null
    : errorBanner;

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

    const parsed = passwordChangeRequestSchema.safeParse({
      current_password: currentPassword,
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
      // Backend revokes all refresh tokens on password change; clear local memory
      // with an epoch guard so a late response never clears a newer session or notice.
      await auth.authorizedRequestThenClear(
        (accessToken) => changePassword(parsed.data, accessToken),
        PASSWORD_CHANGED_NOTICE,
      );
      if (mountedRef.current) {
        setCurrentPassword("");
        setNewPassword("");
        setPasswordConfirmation("");
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        !auth.isSessionActive()
      ) {
        // Session store has already cleared state and set expiry notice.
        return;
      }
      if (mountedRef.current) {
        const mapped = mapAuthError(error, PASSWORD_CHANGE_KNOWN_FIELDS);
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
    <section
      aria-labelledby="password-heading"
      className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8"
    >
      <h2
        id="password-heading"
        className="font-display text-[20px] leading-[1.3] font-bold tracking-[-0.015em] text-text"
      >
        Change password
      </h2>
      <p className="mt-1.5 text-[15px] leading-[1.55] text-muted">
        Changing your password signs you out on every device so you can sign in
        again with your new password.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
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
          label="Current password"
          name="current_password"
          autoComplete="current-password"
          passwordToggle
          maxLength={PASSWORD_MAX_LENGTH}
          value={currentPassword}
          onChange={(event) => {
            setCurrentPassword(event.target.value);
            clearFieldError("current_password");
          }}
          error={fieldErrors.current_password}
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

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting || cooldown.isActive}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-btn border border-border bg-surface px-5 font-display text-[15px] font-bold text-text kl-tabular transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled sm:w-auto"
          >
            {isSubmitting
              ? "Updating password…"
              : cooldown.isActive
                ? `Try again in ${cooldown.remainingSeconds}s`
                : "Update password"}
          </button>
        </div>
      </form>
    </section>
  );
}

