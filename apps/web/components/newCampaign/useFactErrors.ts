import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatMoney } from "../../lib/money";
import { checkFacts, targetLimits, type FactsInput } from "../../lib/newCampaign";
import type { Errors } from "./types";

/** The funding target limits as money text, for example RM 50 and RM 50,000. */
export function useTargetLimits() {
  const locale = useLocale() as Locale;
  return { min: formatMoney(targetLimits.min, locale), max: formatMoney(targetLimits.max, locale) };
}

/** A function that gives the error texts of step 2, in the sequence of the fields. */
export function useFactErrors() {
  const t = useTranslations("NewCampaign");
  const limits = useTargetLimits();
  return (facts: FactsInput): Errors => {
    const found = checkFacts(facts);
    const texts: Errors = {};
    if (found.animalName) texts.animalName = t("errors.animalNameRequired");
    if (found.species) texts.species = t("errors.speciesRequired");
    if (found.careNeed) texts.careNeed = t("errors.careNeedRequired");
    if (found.target) texts.target = t(`errors.target.${found.target}`, limits);
    if (found.evidence) texts.evidence = t(`errors.evidence.${found.evidence}`);
    return texts;
  };
}
