"use client";

import { Button, Radio, StatusMessage, TextField } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { amountLimits, parseAmount, presetAmounts } from "../lib/donation";
import type { AmountError } from "../lib/donation";
import { formatMoney } from "../lib/money";

const other = "other";

/**
 * The amount step of the simulated donation. No amount is selected at the start.
 * A valid amount goes in the URL of the review page, and also in the URL of this step.
 * The form reads the amount from the URL, so the Change link, the Back link and the browser Back button keep it.
 */
export function DonationAmountForm({ campaignId }: { campaignId: string }) {
  // useSearchParams needs a Suspense boundary on a static page. Until the URL is known, no amount is selected.
  return (
    <Suspense fallback={<AmountForm campaignId={campaignId} />}>
      <AmountFormFromUrl campaignId={campaignId} />
    </Suspense>
  );
}

function AmountFormFromUrl({ campaignId }: { campaignId: string }) {
  const result = parseAmount(useSearchParams().get("amount") ?? undefined);
  return <AmountForm campaignId={campaignId} initialAmount={"amount" in result ? result.amount : undefined} />;
}

function AmountForm({ campaignId, initialAmount }: { campaignId: string; initialAmount?: number }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const errorId = useId();
  const otherRef = useRef<HTMLInputElement>(null);

  const isPreset = presetAmounts.some((value) => value === initialAmount);
  const [choice, setChoice] = useState(initialAmount === undefined ? "" : isPreset ? String(initialAmount) : other);
  const [otherText, setOtherText] = useState(initialAmount === undefined || isPreset ? "" : String(initialAmount));
  const [error, setError] = useState<string | null>(null);

  const limits = { min: formatMoney(amountLimits.min, locale), max: formatMoney(amountLimits.max, locale) };
  const errorText: Record<AmountError, string> = {
    required: t("errorRequired"),
    format: t("errorFormat"),
    comma: t("errorComma"),
    min: t("errorMin", limits),
    max: t("errorMax", limits),
  };

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (choice === "") {
      setError(t("errorChoose"));
      event.currentTarget.querySelector<HTMLInputElement>('input[name="amount"]')?.focus();
      return;
    }
    const result = choice === other ? parseAmount(otherText) : { amount: Number(choice) };
    if ("error" in result) {
      setError(errorText[result.error]);
      otherRef.current?.focus();
      return;
    }
    const query = `?amount=${result.amount}`;
    // Next.js supports window.history.replaceState and updates useSearchParams. Back from the review page then has the amount.
    window.history.replaceState(null, "", query);
    router.push(`/campaigns/${campaignId}/donate/review${query}`);
  }

  function select(value: string) {
    setChoice(value);
    setError(null);
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <fieldset className="pk-fieldset" aria-describedby={error ? errorId : undefined}>
        <legend className="pk-legend">{t("amountLegend")}</legend>
        {/* The alert role makes a screen reader say the error when it shows. A change removes it, so the next error shows again. */}
        {error ? <StatusMessage id={errorId} tone="danger" title={error} className="donate-error" /> : null}
        {presetAmounts.map((value) => (
          <Radio
            key={value}
            name="amount"
            value={value}
            checked={choice === String(value)}
            onChange={() => select(String(value))}
            label={formatMoney(value, locale)}
          />
        ))}
        <Radio name="amount" value={other} checked={choice === other} onChange={() => select(other)} label={t("otherOption")} />
        {choice === other ? (
          <TextField
            ref={otherRef}
            label={t("otherLabel")}
            hint={t("otherHint", limits)}
            name="otherAmount"
            inputMode="decimal"
            autoComplete="off"
            value={otherText}
            onChange={(event) => {
              setOtherText(event.target.value);
              setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="donate-other"
          />
        ) : null}
      </fieldset>
      <Button type="submit">{t("continue")}</Button>
    </form>
  );
}
