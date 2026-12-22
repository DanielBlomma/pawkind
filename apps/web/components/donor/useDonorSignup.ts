import { useRef, useState, type FormEvent } from "react";

import { checkDonor, donorProblems, type DonorField, type DonorProblem } from "../../lib/donorCheck";
import type { SignupDone } from "../../lib/donorTypes";
import type { Receipt } from "../../lib/receipts";
import { sendSignup } from "../../lib/sendSignup";

/**
 * The submit of the account form of the receipt: one request at a time, the error and its field, and the result. A
 * receipt outside the new account keeps a pending mark (lib/sendSignup.ts). onFollowSaved gets the save of the Follow.
 */
export function useDonorSignup(receipt: Receipt, animalId: string, onFollowSaved: (saved: boolean) => void) {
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
    // A new alert each time, so a screen reader says the same error again.
    setProblem(null);
    const found = checkDonor(email, password);
    if (found?.field) return [setProblem(found), input(found.field).focus()];
    sending.current = true;
    setSendingNow(true);
    const result = await sendSignup(email, password, receipt, animalId);
    sending.current = false;
    setSendingNow(false);
    if (!("error" in result)) return [onFollowSaved(result.followSaved), setDone(result)];
    const next: DonorProblem = donorProblems[result.error];
    setProblem(next);
    if (next.field) input(next.field).focus();
  }

  return { onSubmit, problem, sendingNow, done };
}
