"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { type InputHTMLAttributes, useId, useState } from "react";

type AuthFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  passwordToggle?: boolean;
};

export function AuthField({
  label,
  optional = false,
  hint,
  error,
  passwordToggle = false,
  type = "text",
  className = "",
  ...props
}: AuthFieldProps) {
  const id = useId();
  const [showPassword, setShowPassword] = useState(false);

  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const resolvedType = passwordToggle
    ? showPassword
      ? "text"
      : "password"
    : type;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={id}
          className="text-[14px] font-semibold leading-[1.4] text-text"
        >
          {label}
        </label>
        {optional ? (
          <span className="text-[13px] font-medium text-muted">Optional</span>
        ) : null}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          type={resolvedType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={[
            "min-h-[52px] w-full rounded-card border bg-surface px-4 text-[16px] leading-[1.5] text-text placeholder:text-disabled transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled",
            error ? "border-error" : "border-border",
            passwordToggle ? "pr-13" : "",
            className,
          ].join(" ")}
          {...props}
        />

        {passwordToggle ? (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-1 inline-flex h-11 w-11 items-center justify-center rounded-card text-muted transition-colors duration-150 ease-out hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {hint && !error ? (
        <p id={hintId} className="text-[13px] leading-[1.4] text-muted">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-[13px] font-medium leading-[1.4] text-text"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

