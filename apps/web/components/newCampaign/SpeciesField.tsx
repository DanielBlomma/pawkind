import { FieldError, Radio } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { newCampaignSpecies } from "../../lib/campaignSpecies";
import { withSpecies } from "./speciesChange";
import type { FactsProps } from "./types";
import type { SuggestionState } from "./useSpeciesSuggestion";

/**
 * The type of animal: native radios, with no default, because a default can make a false fact (#2132). The photo can
 * select a type (B-144); a hint line shows while the selected type is that suggestion.
 */
export function SpeciesField({ facts, setFacts, errors, suggestion }: FactsProps & { suggestion: SuggestionState }) {
  const t = useTranslations("NewCampaign");
  const suggested = suggestion.suggested !== null && facts.species === suggestion.suggested;
  const describedBy = [errors.species ? "nc-species-error" : "", suggested ? "nc-species-suggested" : ""].filter(Boolean);
  return (
    <fieldset className="pk-fieldset" aria-describedby={describedBy.join(" ") || undefined}>
      <legend className="pk-legend">{t("speciesLegend")}</legend>
      {errors.species ? <FieldError id="nc-species-error">{errors.species}</FieldError> : null}
      {suggested ? (
        <p id="nc-species-suggested" className="pk-hint">
          {t("speciesSuggested")}
        </p>
      ) : null}
      {newCampaignSpecies.map((species, index) => (
        <Radio
          key={species}
          // The summary link goes to the first radio.
          id={index === 0 ? "nc-species" : undefined}
          name="species"
          value={species}
          checked={facts.species === species}
          // A click and a key on a radio both give a click, also on the radio that is selected.
          onClick={suggestion.pick}
          onChange={() => setFacts(withSpecies(species))}
          label={t(`species.${species}`)}
        />
      ))}
    </fieldset>
  );
}
