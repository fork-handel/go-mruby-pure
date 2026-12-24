import { useCallback, useState } from "react";

export type FormErrors<T> = Partial<Record<keyof T, string>>;

/**
 * The fields of a form and the error under each. Typing in a field clears that field's error;
 * validation runs on submit, in the container, and puts its findings back with `setErrors`.
 */
export function useFormState<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<FormErrors<T>>({});

  const set = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((
      previous,
    ) => (previous[key] ? { ...previous, [key]: undefined } : previous));
  }, []);

  return { values, errors, set, setErrors };
}

/** True when validation found nothing. */
export const isValid = <T>(errors: FormErrors<T>) =>
  !Object.values(errors).some(Boolean);
