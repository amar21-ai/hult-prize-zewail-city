import { startTransition, type FormEvent } from "react";

/**
 * Submit a form to a useActionState action without React 19's automatic
 * form reset, so people don't lose what they typed when validation fails.
 */
export function keepValues(action: (data: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };
}
