import { useRef, useState, type FormEvent } from "react";

import { useRouter } from "../../i18n/navigation";
import { logIn } from "../../lib/login";

export type LoginError = "errorEmpty" | "errorWrong" | "errorTooMany" | "errorUnavailable";

const errors = { wrong: "errorWrong", tooMany: "errorTooMany", unavailable: "errorUnavailable" } as const;

/** The submit of the login form: one request at a time, the error, and the dashboard after a good login. */
export function useLogin() {
  const router = useRouter();
  const sending = useRef(false);
  const [error, setError] = useState<LoginError | null>(null);
  const [sendingNow, setSendingNow] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const fields = event.currentTarget.elements;
    const email = fields.namedItem("email") as HTMLInputElement;
    const password = fields.namedItem("password") as HTMLInputElement;
    // A new alert each time, so that a screen reader says the same error again.
    setError(null);
    if (!email.value.trim() || !password.value) {
      setError("errorEmpty");
      return (email.value.trim() ? password : email).focus();
    }
    sending.current = true;
    setSendingNow(true);
    // A failed request (no network) is the same as no answer of the server.
    const result = await logIn(email.value.trim(), password.value).catch(() => ({ error: "unavailable" as const }));
    if ("ok" in result) return router.replace("/shelters");
    sending.current = false;
    setSendingNow(false);
    password.value = "";
    setError(errors[result.error]);
    password.focus();
  }

  return { onSubmit, error, sendingNow };
}
