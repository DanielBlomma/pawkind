import { useRef, useState, type FormEvent } from "react";

import { useRouter } from "../../i18n/navigation";
import { signUp } from "../../lib/signup";
import { checkSignup, serverProblems, type SignupField, type SignupProblem } from "../../lib/signupCheck";

/** The submit of the sign-up form: one request at a time, the error, and the own dashboard after a good sign-up. */
export function useSignup() {
  const router = useRouter();
  const sending = useRef(false);
  const [problem, setProblem] = useState<SignupProblem | null>(null);
  const [sendingNow, setSendingNow] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const input = (name: SignupField) => form.elements.namedItem(name) as HTMLInputElement;
    const [name, email, password] = [input("shelterName").value, input("email").value, input("password").value];
    // A new alert each time, so that a screen reader says the same error again.
    setProblem(null);
    const found = checkSignup(name, email, password);
    if (found?.field) {
      setProblem(found);
      return input(found.field).focus();
    }
    sending.current = true;
    setSendingNow(true);
    const result = await signUp(name.trim(), email.trim(), password).catch(() => ({ error: "unavailable" as const }));
    if ("ok" in result) return router.replace("/shelters");
    sending.current = false;
    setSendingNow(false);
    const next: SignupProblem = serverProblems[result.error];
    setProblem(next);
    if (next.field) input(next.field).focus();
  }

  return { onSubmit, problem, sendingNow };
}
