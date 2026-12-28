import { useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import { parseAmount, type AmountError } from "../lib/donation";
import { choiceQuery, parseCampaignIds, sponsorshipLimits } from "../lib/sponsorship";

/** The choice of the discovery page: the selection, the amount, the errors and the submit. */
export function useSponsorChoice(initialIds: string[], initialAmount: string) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(initialIds);
  const [amountText, setAmountText] = useState(initialAmount);
  const [chooseError, setChooseError] = useState(false);
  const [amountError, setAmountError] = useState<AmountError | null>(null);

  function toggle(id: string, checked: boolean) {
    // Keep the sequence of parseCampaignIds, so the parts have a stable sequence.
    const others = selected.filter((other) => other !== id);
    setSelected(parseCampaignIds((checked ? [...others, id] : others).join(",")));
    setChooseError(false);
  }

  function changeAmount(text: string) {
    setAmountText(text);
    setAmountError(null);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseAmount(amountText, sponsorshipLimits);
    setChooseError(selected.length === 0);
    setAmountError("error" in result ? result.error : null);
    if (selected.length === 0 || "error" in result) {
      const field = selected.length === 0 ? "campaigns" : "amount";
      event.currentTarget.querySelector<HTMLInputElement>(`input[name="${field}"]`)?.focus();
      return;
    }
    const query = choiceQuery({ campaignIds: selected, amount: result.amount });
    // Back from the review page then keeps the choice.
    window.history.replaceState(null, "", query);
    router.push(`/sponsors/review${query}`);
  }

  return { selected, toggle, amountText, changeAmount, chooseError, amountError, onSubmit };
}
