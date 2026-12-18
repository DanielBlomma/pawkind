"use client";

import { Select, TextField } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import type { Ref } from "react";

import { causeValues, locationValues, speciesValues, type CampaignFilters } from "../lib/campaigns";

interface Props {
  filters: CampaignFilters;
  onChange: (name: keyof CampaignFilters, value: string) => void;
  searchRef: Ref<HTMLInputElement>;
}

/** The search field and the three filters of the browse page. */
export function BrowseFilters({ filters, onChange, searchRef }: Props) {
  const t = useTranslations();
  const change = (name: keyof CampaignFilters) => (event: { target: { value: string } }) =>
    onChange(name, event.target.value);
  const filter = (name: "species" | "location" | "cause", values: readonly string[], group: string, all: string) => (
    <Select label={t(`Browse.${name}Label`)} value={filters[name]} onChange={change(name)}>
      <option value="">{t(`Browse.${all}`)}</option>
      {values.map((value) => (
        <option key={value} value={value}>
          {t(`${group}.${value}`)}
        </option>
      ))}
    </Select>
  );
  return (
    <form role="search" className="browse-filters" onSubmit={(event) => event.preventDefault()}>
      <TextField
        ref={searchRef}
        type="search"
        label={t("Browse.searchLabel")}
        hint={t("Browse.searchHint")}
        value={filters.query}
        onChange={change("query")}
      />
      {filter("species", speciesValues, "Species", "allSpecies")}
      {filter("location", locationValues, "Locations", "allLocations")}
      {filter("cause", causeValues, "Causes", "allCauses")}
    </form>
  );
}
