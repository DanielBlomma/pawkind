import { useTranslations } from "next-intl";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";

import type { NewCampaignSpecies } from "../../lib/campaignSpecies";
import type { FactsInput } from "../../lib/newCampaign";
import { fetchSuggestion } from "../../lib/speciesSuggestion";

/** The type of animal from the photo (B-144). After the shelter selects a type, no suggestion replaces it. */
export function useSpeciesSuggestion(setFacts: Dispatch<SetStateAction<FactsInput>>) {
  const t = useTranslations("NewCampaign");
  const [suggested, setSuggested] = useState<NewCampaignSpecies | null>(null);
  /** The text of the polite live region: one time for each photo, and only when the form selected a type. */
  const [announcement, setAnnouncement] = useState("");
  const picked = useRef(false);
  const request = useRef(0);

  /** Starts when the shelter selects a photo. Only the last photo counts. url rejects when it is not a photo. */
  async function suggest(url: Promise<string>) {
    const current = ++request.current;
    setAnnouncement("");
    const species = await url.then(fetchSuggestion, () => null);
    if (current !== request.current || picked.current) return;
    setSuggested(species);
    setFacts((facts) => ({ ...facts, species: species ?? "" }));
    if (species) setAnnouncement(t("speciesSuggestedAnnounce", { species: t(`species.${species}`) }));
  }

  function pick() {
    picked.current = true;
  }

  return { suggested, announcement, suggest, pick };
}

export type SuggestionState = ReturnType<typeof useSpeciesSuggestion>;
