"use client";

import { useTranslations } from "next-intl";

import { causeValues, type Cause } from "../lib/campaigns";
import { useHydrated } from "../lib/useHydrated";

interface Props {
  cause: Cause | "";
  onChange: (cause: Cause | "") => void;
}

/**
 * The type-of-help chips of Discover, native buttons with the artifact pill style. The chip "All" is the reset. The
 * selected chip has aria-pressed, the filled style and a check mark, so its state does not show by colour alone.
 * Disabled until hydration (#2413).
 */
export function CauseChips({ cause, onChange }: Props) {
  const t = useTranslations();
  const hydrated = useHydrated();
  const chip = (value: Cause | "", label: string) => {
    const selected = value === cause;
    return (
      <button
        key={value || "all"}
        type="button"
        className="list-chip"
        aria-pressed={selected}
        disabled={!hydrated}
        onClick={() => onChange(value)}
      >
        {selected && <span aria-hidden="true">✓</span>}
        {label}
      </button>
    );
  };
  return (
    <div role="group" aria-label={t("Browse.causeLabel")} className="browse-chips">
      {chip("", t("Browse.allChip"))}
      {causeValues.map((value) => chip(value, t(`Causes.${value}`)))}
    </div>
  );
}
