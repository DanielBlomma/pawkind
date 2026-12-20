import { FieldError, Radio } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { newCampaignSpecies } from "../../lib/campaignSpecies";
import type { FactsProps } from "./types";

/** The type of animal: native radios, with no default, because a default can make a false fact (#2132). */
export function SpeciesField({ facts, setFacts, errors }: FactsProps) {
  const t = useTranslations("NewCampaign");
  return (
    <fieldset className="pk-fieldset" aria-describedby={errors.species ? "nc-species-error" : undefined}>
      <legend className="pk-legend">{t("speciesLegend")}</legend>
      {errors.species ? <FieldError id="nc-species-error">{errors.species}</FieldError> : null}
      {newCampaignSpecies.map((species, index) => (
        <Radio
          key={species}
          // The summary link goes to the first radio.
          id={index === 0 ? "nc-species" : undefined}
          name="species"
          value={species}
          checked={facts.species === species}
          onChange={() => setFacts({ ...facts, species })}
          label={t(`species.${species}`)}
        />
      ))}
    </fieldset>
  );
}
