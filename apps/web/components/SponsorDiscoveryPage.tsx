"use client";

import { Button, Checkbox, Select, StatusMessage, TextField } from "@pawkind/design-system";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useId, useRef, useState } from "react";
import type { FormEvent } from "react";

import { useRouter } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { causeValues, type Cause } from "../lib/campaigns";
import { parseAmount, type AmountError } from "../lib/donation";
import { formatMoney } from "../lib/money";
import { choiceQuery, parseCampaignIds, sponsorOpportunities, sponsorshipLimits } from "../lib/sponsorship";
import { CampaignProgress } from "./CampaignProgress";
import { SimulationNotice } from "./SimulationNotice";

/**
 * Screen 8, sponsor discovery: the sponsor filters the opportunities by type of help, selects one campaign or more,
 * and enters one amount. The selection and the amount go in the URL of the review page, and also in the URL of this page,
 * so the Change link, the Back link and the browser Back button keep them.
 */
export function SponsorDiscoveryPage() {
  // useSearchParams needs a Suspense boundary. Until the URL is known, nothing is selected.
  return (
    <Suspense fallback={<Discovery />}>
      <DiscoveryFromUrl />
    </Suspense>
  );
}

function DiscoveryFromUrl() {
  const params = useSearchParams();
  return (
    <Discovery initialIds={parseCampaignIds(params.get("campaigns") ?? undefined)} initialAmount={params.get("amount") ?? ""} />
  );
}

function Discovery({ initialIds = [], initialAmount = "" }: { initialIds?: string[]; initialAmount?: string }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const chooseErrorId = useId();
  const amountRef = useRef<HTMLInputElement>(null);

  const [cause, setCause] = useState<Cause | "">("");
  const [selected, setSelected] = useState<string[]>(initialIds);
  const [amountText, setAmountText] = useState(initialAmount);
  const [chooseError, setChooseError] = useState(false);
  const [amountError, setAmountError] = useState<AmountError | null>(null);

  const shown = sponsorOpportunities.filter(({ campaign }) => cause === "" || campaign.cause === cause);
  const limits = { min: formatMoney(sponsorshipLimits.min, locale), max: formatMoney(sponsorshipLimits.max, locale) };
  const amountErrorText: Record<AmountError, string> = {
    required: t("Donate.errorRequired"),
    format: t("Donate.errorFormat"),
    comma: t("Donate.errorComma"),
    min: t("Donate.errorMin", limits),
    max: t("Donate.errorMax", limits),
  };

  function toggle(id: string, checked: boolean) {
    // The selection keeps the fixture sequence, so the parts on the next pages have a stable sequence.
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    setSelected(parseCampaignIds([...next].join(",")));
    setChooseError(false);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = parseAmount(amountText, sponsorshipLimits);
    const noCampaign = selected.length === 0;
    setChooseError(noCampaign);
    setAmountError("error" in result ? result.error : null);
    if (noCampaign) {
      event.currentTarget.querySelector<HTMLInputElement>('input[name="campaigns"]')?.focus();
      return;
    }
    if ("error" in result) {
      amountRef.current?.focus();
      return;
    }
    const query = choiceQuery({ campaignIds: selected, amount: result.amount });
    // Next.js supports window.history.replaceState. Back from the review page then has the selection and the amount.
    window.history.replaceState(null, "", query);
    router.push(`/sponsors/review${query}`);
  }

  return (
    <>
      <h1>{t("Sponsors.title")}</h1>
      <p>{t("Sponsors.intro")}</p>
      <SimulationNotice flow="Sponsors" />
      <form role="search" className="sponsor-filter" onSubmit={(event) => event.preventDefault()}>
        <Select label={t("Browse.causeLabel")} value={cause} onChange={(event) => setCause(event.target.value as Cause | "")}>
          <option value="">{t("Browse.allCauses")}</option>
          {causeValues.map((value) => (
            <option key={value} value={value}>
              {t(`Causes.${value}`)}
            </option>
          ))}
        </Select>
      </form>
      <p>{t("Sponsors.rule")}</p>
      {/* The live region is always on the page and has only the count, the same as on Discover. */}
      <p role="status" className="browse-count">
        {t("Browse.results", { count: shown.length })}
      </p>

      <form onSubmit={onSubmit} noValidate>
        <fieldset className="pk-fieldset" aria-describedby={chooseError ? chooseErrorId : undefined}>
          <legend className="pk-legend">{t("Sponsors.campaignsLegend")}</legend>
          <p className="pk-hint">{t("Sponsors.campaignsHint")}</p>
          {chooseError ? <StatusMessage id={chooseErrorId} tone="danger" title={t("Sponsors.errorChoose")} className="donate-error" /> : null}
          <ul className="browse-list sponsor-list">
            {shown.map(({ campaign, animal, shelter }) => {
              const detailsId = `sponsor-${campaign.id}`;
              return (
                <li key={campaign.id} className="pk-card browse-card">
                  <Checkbox
                    name="campaigns"
                    value={campaign.id}
                    checked={selected.includes(campaign.id)}
                    onChange={(event) => toggle(campaign.id, event.target.checked)}
                    label={<strong>{campaign.name[locale]}</strong>}
                    aria-describedby={detailsId}
                    className="sponsor-choice"
                  />
                  <div id={detailsId} className="sponsor-details">
                    <p className="demo-label">{t("Browse.demoLabel")}</p>
                    <p>
                      {t("Browse.animalAt", {
                        animal: animal.name,
                        shelter: shelter.name,
                        location: t(`Locations.${shelter.location}`),
                      })}
                    </p>
                    <p>
                      {t("Sponsors.why", {
                        cause: t(`Causes.${campaign.cause}`),
                        amount: formatMoney(campaign.target - campaign.raised, locale),
                      })}
                    </p>
                    <p>{campaign.purpose[locale]}</p>
                    <CampaignProgress campaign={campaign} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="browse-count">{t("Sponsors.selected", { count: selected.length })}</p>
        </fieldset>
        <TextField
          ref={amountRef}
          label={t("Sponsors.amountLabel")}
          hint={t("Sponsors.amountHint", limits)}
          error={amountError ? amountErrorText[amountError] : undefined}
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          value={amountText}
          onChange={(event) => {
            setAmountText(event.target.value);
            setAmountError(null);
          }}
          className="donate-other"
        />
        <Button type="submit">{t("Donate.continue")}</Button>
      </form>
    </>
  );
}
