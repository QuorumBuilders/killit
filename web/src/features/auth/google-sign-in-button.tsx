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
  const disabledRef = useRef(disabled);
  const onCredentialRef = useRef(onCredential);
  const onUnavailableRef = useRef(onUnavailable);
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    disabledRef.current = disabled;
    onCredentialRef.current = onCredential;
    onUnavailableRef.current = onUnavailable;
  }, [disabled, onCredential, onUnavailable]);

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;

    function handleScriptError(failedScript?: HTMLScriptElement | null) {
      if (failedScript) {
        failedScript.dataset.status = "error";
        failedScript.remove();
      }
      if (cancelled) return;
      setScriptFailed(true);
      onUnavailableRef.current(
        "Google sign-in is unavailable right now. Use email and password instead.",
      );
    }

    function renderGoogleButton(loadedScript?: HTMLScriptElement | null) {
      if (cancelled) return;
      const gsi = window.google?.accounts?.id;
      const container = containerRef.current;
      if (!gsi) {
        handleScriptError(loadedScript);
        return;
      }
      if (!container) {
        return;
      }
      if (loadedScript) {
        loadedScript.dataset.status = "loaded";
      }

      gsi.initialize({
        client_id: clientId,
        ux_mode: "popup",
        cancel_on_tap_outside: true,
        callback: (response) => {
          if (cancelled || disabledRef.current) return;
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

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    let script = document.querySelector<HTMLScriptElement>(
      `script[${GIS_SCRIPT_ATTR}="true"]`,
    );

    if (script && script.dataset.status === "error") {
      script.remove();
      script = null;
    }

    if (script) {
      const existingScript = script;
      const onLoad = () => renderGoogleButton(existingScript);
      const onError = () => handleScriptError(existingScript);
      existingScript.addEventListener("load", onLoad);
      existingScript.addEventListener("error", onError);
      return () => {
        cancelled = true;
        existingScript.removeEventListener("load", onLoad);
        existingScript.removeEventListener("error", onError);
      };
    }

    const createdScript = document.createElement("script");
    createdScript.src = GIS_SCRIPT_SRC;
    createdScript.async = true;
    createdScript.defer = true;
    createdScript.dataset.status = "loading";
    createdScript.setAttribute(GIS_SCRIPT_ATTR, "true");
    const onLoad = () => renderGoogleButton(createdScript);
    const onError = () => handleScriptError(createdScript);
    createdScript.addEventListener("load", onLoad);
    createdScript.addEventListener("error", onError);
    document.head.appendChild(createdScript);

    return () => {
      cancelled = true;
      createdScript.removeEventListener("load", onLoad);
      createdScript.removeEventListener("error", onError);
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
        inert={disabled}
        className={
          disabled
            ? "pointer-events-none flex min-h-11 justify-center opacity-50"
            : "flex min-h-11 justify-center"
        }
      >
        <div ref={containerRef} className="w-full max-w-[396px]" />
      </div>
    </div>
  );
}
