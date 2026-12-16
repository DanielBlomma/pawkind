"use client";

import { Button, Checkbox, Radio, StatusMessage, TextField } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";

const amounts = [20, 50, 100];

/** A demo form. It sends nothing: the submit shows a "Simulated" status only. */
export function DonationForm() {
  const t = useTranslations("Demo");
  const locale = useLocale() as Locale;
  const [amount, setAmount] = useState(amounts[0]);
  const [done, setDone] = useState(false);
  const money = formatMoney(amount, locale);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setDone(true);
      }}
    >
      <fieldset className="pk-fieldset">
        <legend className="pk-legend">{t("amountLegend")}</legend>
        {amounts.map((value) => (
          <Radio
            key={value}
            name="amount"
            value={value}
            checked={value === amount}
            onChange={() => {
              setAmount(value);
              setDone(false);
            }}
            label={formatMoney(value, locale)}
          />
        ))}
      </fieldset>
      <TextField label={t("messageLabel")} hint={t("messageHint")} name="message" />
      <Checkbox label={t("anonymousLabel")} name="anonymous" />
      <Button type="submit">{t("submit", { amount: money })}</Button>
      <div className="demo-result" aria-live="polite">
        {done ? (
          <StatusMessage tone="success" title={t("resultTitle")}>
            <p>{t("resultText", { amount: money })}</p>
          </StatusMessage>
        ) : null}
      </div>
    </form>
  );
}
