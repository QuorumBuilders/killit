import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";

import { ApiError } from "@/services/api-error";

export function reportFormError<Values extends FieldValues>(form: UseFormReturn<Values>, error: unknown) {
  let mapped = false;
  if (error instanceof ApiError) {
    for (const [name, message] of Object.entries(error.fields)) {
      if (Object.hasOwn(form.getValues(), name)) {
        form.setError(name as FieldPath<Values>, { type: "server", message }, { shouldFocus: !mapped });
        mapped = true;
      }
    }
  }
  if (!mapped) form.setError("root.server", {
    type: "server", message: error instanceof ApiError ? error.message : "Could not complete the request. Please try again.",
  });
}

export function useAuthAction<Values extends FieldValues, Result>(
  form: UseFormReturn<Values>, request: (values: Values) => Promise<Result>,
  success: (response: Result, values: Values) => void | Promise<void>,
) {
  const mutation = useMutation({ mutationFn: request, retry: false, gcTime: 0, networkMode: "always" });
  const locked = useRef(false);
  const mounted = useRef(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  async function submit() {
    if (locked.current) return;
    locked.current = true;
    try {
      await form.handleSubmit(async (values) => {
        setBusy(true);
        try {
          const response = await mutation.mutateAsync(values);
          if (mounted.current) await success(response, values);
        } catch (error) {
          if (mounted.current) reportFormError(form, error);
        } finally {
          mutation.reset();
        }
      })();
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return { submit, busy };
}
