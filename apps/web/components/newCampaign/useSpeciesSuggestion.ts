import { useRef, useState, type Dispatch, type SetStateAction } from "react";

import type { NewCampaignSpecies } from "../../lib/campaignSpecies";
import type { FactsInput } from "../../lib/newCampaign";
import { fetchSuggestion } from "../../lib/speciesSuggestion";
import { keepFocus, withSpecies, withoutSpecies } from "./speciesChange";
import type { Errors } from "./types";

type Set<T> = Dispatch<SetStateAction<T>>;

/** The type of animal from the photo (B-144). After the shelter selects a type, no suggestion replaces it. */
export function useSpeciesSuggestion(setFacts: Set<FactsInput>, setErrors: Set<Errors>) {
  const [suggested, setSuggested] = useState<NewCampaignSpecies | null>(null);
  const picked = useRef(false);
  const request = useRef(0);
  const stale = (current: number) => current !== request.current || picked.current;

  /**
   * At each photo. Only the last photo counts. url rejects when it is not a photo. The type of the earlier photo goes,
   * unless the shelter selected it. The suggestion removes the error of the type.
   */
  async function suggest(url: Promise<string>) {
    const current = ++request.current;
    setSuggested(null);
    if (!picked.current) setFacts(withSpecies(""));
    const copy = await url.catch(() => null);
    if (copy === null || stale(current)) return;
    const species = await fetchSuggestion(copy);
    if (!species || stale(current)) return;
    keepFocus(species, () => {
      setSuggested(species);
      setFacts(withSpecies(species));
      setErrors(withoutSpecies);
    });
  }

  function pick() {
    picked.current = true;
    setSuggested(null);
  }

  return { suggested, suggest, pick };
}

export type SuggestionState = ReturnType<typeof useSpeciesSuggestion>;
