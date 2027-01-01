"use client";

import { AlertCircle, CheckCircle2, RefreshCw, ShieldAlert, User } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { getProfile, updateProfile } from "@/features/auth/api";
import { AuthField } from "@/features/auth/auth-field";
import { useAuth } from "@/features/auth/auth-provider";
import { mapAuthError, mapZodFieldErrors } from "@/features/auth/errors";
import {
  NAME_MAX_LENGTH,
  type Profile,
  type ProfileUpdateRequest,
  profileUpdateRequestSchema,
} from "@/features/auth/schemas";
import { ApiError, type ApiFieldErrors } from "@/lib/api-client";

import { PasswordChangeForm } from "./password-change-form";
import {
  formatUserRole,
  getProfileDisplayName,
  getProfileInitials,
} from "./profile-helpers";

const PROFILE_KNOWN_FIELDS = ["first_name", "last_name"] as const;

export function ProfileSettingsPanel() {
  const auth = useAuth();
  const mountedRef = useRef(true);
  const savingRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { authorizedRequest, isSessionActive } = auth;

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProfile() {
      try {
        const response = await authorizedRequest((accessToken) =>
          getProfile(accessToken, { signal: controller.signal }),
        );
        if (controller.signal.aborted) return;
        setProfile(response.data);
        setFirstName(response.data.first_name);
        setLastName(response.data.last_name);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401 && !isSessionActive()) {
          return;
        }
        const mapped = mapAuthError(error);
        setLoadError(
          mapped.banner ?? "Could not load your profile. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted && isSessionActive()) {
          setIsLoading(false);
        }
      }
    }

    void fetchProfile();

    return () => {
      controller.abort();
    };
  }, [authorizedRequest, isSessionActive, reloadKey]);

  function handleRetryLoad() {
    setIsLoading(true);
    setLoadError(null);
    setReloadKey((current) => current + 1);
  }

  const trimmedFirst = firstName.trim();
  const trimmedLast = lastName.trim();
  const firstChanged = profile !== null && trimmedFirst !== profile.first_name;
  const lastChanged = profile !== null && trimmedLast !== profile.last_name;
  const isDirty = firstChanged || lastChanged;

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!Object.hasOwn(current, field)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || savingRef.current || !isDirty) return;

    setSaveError(null);
    setSaveNotice(null);

    const candidate: ProfileUpdateRequest = {};
    if (firstChanged) candidate.first_name = firstName;
    if (lastChanged) candidate.last_name = lastName;

    const parsed = profileUpdateRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFieldErrors(mapZodFieldErrors(parsed.error));
      return;
    }

    setFieldErrors({});
    savingRef.current = true;
    setIsSaving(true);

    try {
      const response = await auth.authorizedRequest((accessToken) =>
        updateProfile(parsed.data, accessToken),
      );
      if (mountedRef.current) {
        setProfile(response.data);
        setFirstName(response.data.first_name);
        setLastName(response.data.last_name);
        setSaveNotice(response.message || "Profile updated.");
      }
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 401 &&
        !auth.isSessionActive()
      ) {
        return;
      }
      if (mountedRef.current) {
        const mapped = mapAuthError(error, PROFILE_KNOWN_FIELDS);
        setFieldErrors(mapped.fieldErrors);
        setSaveError(mapped.banner);
      }
    } finally {
      savingRef.current = false;
      if (mountedRef.current) {
        setIsSaving(false);
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6" aria-busy="true">
        <div className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 shrink-0 rounded-pill bg-sunken" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-5 w-40 rounded-card bg-sunken" />
              <div className="h-4 w-56 rounded-card bg-sunken" />
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="h-[52px] rounded-card bg-sunken" />
            <div className="h-[52px] rounded-card bg-sunken" />
          </div>
        </div>
        <div className="h-56 rounded-card border border-border bg-surface p-6 shadow-card sm:p-8" />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <section
        role="alert"
        className="rounded-card border border-error bg-error-tint p-6 sm:p-8"
      >
        <div className="flex items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0 text-error"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="font-display text-[18px] font-bold text-text">
                Could not load profile
              </h2>
              <p className="mt-1 text-[15px] leading-[1.55] text-text">
                {loadError ?? "Your profile could not be loaded right now."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetryLoad}
              className="inline-flex min-h-11 items-center gap-2 self-start rounded-btn border border-border bg-surface px-4 text-[14px] font-semibold text-text transition-colors duration-150 ease-out hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const displayName = getProfileDisplayName(profile);
  const initials = getProfileInitials(profile);
  const roleLabel = formatUserRole(profile.role);

  return (
    <div className="flex flex-col gap-6">
      <section
        aria-labelledby="profile-heading"
        className="rounded-card border border-border bg-surface p-6 shadow-card sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-border pb-6">
          <div
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-pill border border-border bg-sunken font-display text-[18px] font-bold text-text"
          >
            {initials ? (
              initials
            ) : (
              <User className="h-6 w-6 text-muted" strokeWidth={2} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="profile-heading"
              className="truncate font-display text-[20px] leading-[1.25] font-bold tracking-[-0.015em] text-text"
            >
              {displayName}
            </h2>
            <p className="mt-0.5 truncate text-[15px] text-muted">{profile.email}</p>
          </div>

          <div
            className={[
              "inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-[13px] font-semibold text-text",
              profile.is_email_verified ? "bg-success-tint" : "bg-error-tint",
            ].join(" ")}
          >
            {profile.is_email_verified ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-success"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <ShieldAlert
                className="h-4 w-4 shrink-0 text-error"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <span>
              {profile.is_email_verified ? "Email verified" : "Email unverified"}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 border-b border-border pb-6 sm:grid-cols-2">
          <div>
            <dt className="text-[13px] font-medium text-muted">Email address</dt>
            <dd className="mt-1 break-all text-[15px] font-medium text-text">
              {profile.email}
            </dd>
          </div>
          <div>
            <dt className="text-[13px] font-medium text-muted">Account role</dt>
            <dd className="mt-1 text-[15px] font-medium text-text">{roleLabel}</dd>
          </div>
        </dl>

        <form onSubmit={handleSaveProfile} noValidate className="mt-6 flex flex-col gap-4">
          {saveNotice ? (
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
              <p>{saveNotice}</p>
            </div>
          ) : null}

          {saveError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-card border border-error bg-error-tint px-4 py-3 text-[14px] leading-[1.5] text-text"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-error"
                strokeWidth={2}
                aria-hidden="true"
              />
              <p>{saveError}</p>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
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
                setSaveNotice(null);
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
                setSaveNotice(null);
              }}
              error={fieldErrors.last_name}
            />
          </div>

          <p className="text-[13px] leading-[1.45] text-muted">
            Email address, account role, and verification status are read-only.
          </p>

          <div className="pt-1">
            <button
              type="submit"
              disabled={!isDirty || isSaving}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-btn bg-primary-strong px-5 font-display text-[15px] font-bold text-on-primary transition-colors duration-150 ease-out hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:bg-sunken disabled:text-disabled sm:w-auto"
            >
              {isSaving ? "Saving changes…" : "Save changes"}
            </button>
          </div>
        </form>
      </section>

      <PasswordChangeForm />
    </div>
  );
}
