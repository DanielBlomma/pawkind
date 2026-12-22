import { useRef, useState, type FormEvent } from "react";

import { donorSignUp } from "../../lib/donorActions";
import { checkDonor, donorProblems, tabReceipt, type DonorField, type DonorProblem } from "../../lib/donorCheck";
import type { Receipt } from "../../lib/receipts";

export type SignupDone = "ok" | "claimFailed";

/**
 * The submit of the account form of the receipt: one request at a time, the error and its field, and the result.
 * The receipt of this tab and the local Follow of its animal go into the new account.
 */
export function useDonorSignup(receipt: Receipt, animalId: string) {
  const sending = useRef(false);
  const [problem, setProblem] = useState<DonorProblem | null>(null);
  const [sendingNow, setSendingNow] = useState(false);
  const [done, setDone] = useState<SignupDone | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const input = (name: DonorField) => form.elements.namedItem(name) as HTMLInputElement;
    const [email, password] = [input("email").value, input("password").value];
    // A new alert each time, so that a screen reader says the same error again.
    setProblem(null);
    const found = checkDonor(email, password);
    if (found?.field) {
      setProblem(found);
      return input(found.field).focus();
    }
    sending.current = true;
    setSendingNow(true);
    const result = await donorSignUp(email.trim(), password, tabReceipt(receipt, animalId)).catch(() => ({ error: "unavailable" as const }));
    sending.current = false;
    setSendingNow(false);
    if ("ok" in result || result.error === "claimFailed") return setDone("ok" in result ? "ok" : "claimFailed");
    const next: DonorProblem = donorProblems[result.error];
    setProblem(next);
    if (next.field) input(next.field).focus();
  }

  return { onSubmit, problem, sendingNow, done, setDone };
}
