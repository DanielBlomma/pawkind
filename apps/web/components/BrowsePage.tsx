"use client";

import { Button, Select, TextField } from "@pawkind/design-system";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useRef, useState } from "react";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import {
  campaignViews,
  causeValues,
  filterCampaigns,
  locationValues,
  noFilters,
  speciesValues,
  type CampaignFilters,
  type CampaignView,
} from "../lib/campaigns";
import { formatMoney } from "../lib/money";

/** Screen 1: browse, search and filter the demo campaigns. The list updates on each change. */
export function BrowsePage() {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const [filters, setFilters] = useState<CampaignFilters>(noFilters);
  const searchRef = useRef<HTMLInputElement>(null);
  const results = filterCampaigns(campaignViews, filters, locale);
  const filtered = filters.query.trim() !== "" || filters.species !== "" || filters.location !== "" || filters.cause !== "";

  const change = (name: keyof CampaignFilters) => (event: { target: { value: string } }) =>
    setFilters((current) => ({ ...current, [name]: event.target.value }));

  function clear() {
    setFilters(noFilters);
    // The button goes away, so the focus goes to the search field.
    searchRef.current?.focus();
  }

  return (
    <>
      <h1>{t("Browse.title")}</h1>
      <p>{t("Browse.intro")}</p>
      <form role="search" className="browse-filters" onSubmit={(event) => event.preventDefault()}>
        <TextField
          ref={searchRef}
          type="search"
          label={t("Browse.searchLabel")}
          hint={t("Browse.searchHint")}
          value={filters.query}
          onChange={change("query")}
        />
        <Select label={t("Browse.speciesLabel")} value={filters.species} onChange={change("species")}>
          <option value="">{t("Browse.allSpecies")}</option>
          {speciesValues.map((value) => (
            <option key={value} value={value}>
              {t(`Species.${value}`)}
            </option>
          ))}
        </Select>
        <Select label={t("Browse.locationLabel")} value={filters.location} onChange={change("location")}>
          <option value="">{t("Browse.allLocations")}</option>
          {locationValues.map((value) => (
            <option key={value} value={value}>
              {t(`Locations.${value}`)}
            </option>
          ))}
        </Select>
        <Select label={t("Browse.causeLabel")} value={filters.cause} onChange={change("cause")}>
          <option value="">{t("Browse.allCauses")}</option>
          {causeValues.map((value) => (
            <option key={value} value={value}>
              {t(`Causes.${value}`)}
            </option>
          ))}
        </Select>
      </form>
      {/* The live region is always on the page and has only the count, so a screen reader reads each new count. */}
      <p role="status" className="browse-count">
        {t("Browse.results", { count: results.length })}
      </p>
      {results.length === 0 && <p>{t("Browse.noResults")}</p>}
      {filtered && (
        <Button variant="secondary" onClick={clear}>
          {t("Browse.clear")}
        </Button>
      )}
      <ul className="browse-list">
        {results.map((view) => (
          <CampaignCard key={view.campaign.id} view={view} locale={locale} />
        ))}
      </ul>
    </>
  );
}

function CampaignCard({ view: { campaign, animal, shelter }, locale }: { view: CampaignView; locale: Locale }) {
  const t = useTranslations();
  const format = useFormatter();
  const ratio = campaign.target > 0 ? campaign.raised / campaign.target : 0;
  return (
    <li className="pk-card browse-card">
      {/* A mock drawing of the species. It gives no information that the text does not give, so it is decorative. */}
      <Image className="browse-image" src={animal.image} alt="" width={160} height={90} unoptimized />
      <h2 className="browse-name">
        <Link href={`/campaigns/${campaign.id}`} className="pk-link browse-link">
          {campaign.name[locale]}
        </Link>
      </h2>
      <p className="demo-label">{t("Browse.demoLabel")}</p>
      <p>
        {t("Browse.animalAt", {
          animal: animal.name,
          shelter: shelter.name,
          location: t(`Locations.${shelter.location}`),
        })}
      </p>
      <p>{t("Browse.facts", { cause: t(`Causes.${campaign.cause}`), species: t(`Species.${animal.species}`) })}</p>
      <p>{campaign.purpose[locale]}</p>
      <p className="browse-progress-text">
        {t("Browse.progress", {
          raised: formatMoney(campaign.raised, locale),
          target: formatMoney(campaign.target, locale),
          percent: format.number(ratio, { style: "percent", maximumFractionDigits: 0 }),
        })}
      </p>
      {/* The bar shows the same value as the text above, so it is hidden from screen readers. */}
      <div className="browse-bar" aria-hidden="true">
        <div className="browse-bar-fill" style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
    </li>
  );
}
