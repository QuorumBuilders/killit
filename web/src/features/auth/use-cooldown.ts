"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Tracks a whole-second cooldown timer (used for `Retry-After` and OTP resend).
 */
export function useCooldown(initialSeconds = 0) {
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.max(0, Math.ceil(initialSeconds)),
  );
  const isActive = remainingSeconds > 0;

  useEffect(() => {
    if (!isActive) return;

    const timerId = window.setInterval(() => {
      setRemainingSeconds((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isActive]);

  const start = useCallback((seconds: number) => {
    setRemainingSeconds(Math.max(0, Math.ceil(seconds)));
  }, []);

  return {
    remainingSeconds,
    isActive,
    start,
  };
}
