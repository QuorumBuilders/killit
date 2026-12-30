"use client";

import { useEffect, useRef, useState } from "react";

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleIdentityServices = {
  accounts?: {
    id?: {
      initialize: (config: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        cancel_on_tap_outside?: boolean;
        ux_mode?: "popup" | "redirect";
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: {
          type?: "standard" | "icon";
          theme?: "outline" | "filled_blue" | "filled_black";
          size?: "large" | "medium" | "small";
          text?: "signin_with" | "continue_with";
          shape?: "rectangular" | "pill";
          width?: number;
        },
      ) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const GIS_SCRIPT_ATTR = "data-killit-google-gsi";

type GoogleSignInButtonProps = {
  disabled?: boolean;
  onCredential: (idToken: string) => void;
  onUnavailable: (message: string) => void;
};

export function GoogleSignInButton({
  disabled = false,
  onCredential,
  onUnavailable,
}: GoogleSignInButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onUnavailableRef = useRef(onUnavailable);
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onUnavailableRef.current = onUnavailable;
  }, [onCredential, onUnavailable]);

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;

    function renderGoogleButton() {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      const container = containerRef.current;
      if (!gsi || !container) {
        return;
      }

      gsi.initialize({
        client_id: clientId,
        ux_mode: "popup",
        cancel_on_tap_outside: true,
        callback: (response) => {
          if (cancelled) return;
          const token =
            typeof response.credential === "string" ? response.credential : "";
          if (!token) {
            onUnavailableRef.current(
              "Google sign-in did not return a valid token. Please try again.",
            );
            return;
          }
          onCredentialRef.current(token);
        },
      });

      container.innerHTML = "";
      const width = Math.min(
        396,
        Math.max(220, Math.floor(container.clientWidth || 320)),
      );
      gsi.renderButton(container, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width,
      });
    }

    function handleScriptError() {
      if (cancelled) return;
      setScriptFailed(true);
      onUnavailableRef.current(
        "Google sign-in is unavailable right now. Use email and password instead.",
      );
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    let script = document.querySelector<HTMLScriptElement>(
      `script[${GIS_SCRIPT_ATTR}="true"]`,
    );

    if (script) {
      script.addEventListener("load", renderGoogleButton);
      script.addEventListener("error", handleScriptError);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", renderGoogleButton);
        script?.removeEventListener("error", handleScriptError);
      };
    }

    script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute(GIS_SCRIPT_ATTR, "true");
    script.addEventListener("load", renderGoogleButton);
    script.addEventListener("error", handleScriptError);
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script?.removeEventListener("load", renderGoogleButton);
      script?.removeEventListener("error", handleScriptError);
    };
  }, [clientId]);

  if (!clientId || scriptFailed) {
    return null;
  }

  return (
    <div className="mt-2 flex flex-col gap-4">
      <div className="flex items-center gap-3 text-[13px] font-medium text-muted">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span>or</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <div
        className={
          disabled
            ? "pointer-events-none flex min-h-11 justify-center opacity-50"
            : "flex min-h-11 justify-center"
        }
        aria-disabled={disabled || undefined}
      >
        <div ref={containerRef} className="w-full max-w-[396px]" />
      </div>
    </div>
  );
}
