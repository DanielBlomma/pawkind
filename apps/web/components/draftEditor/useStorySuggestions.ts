import { useState } from "react";

import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { AiText } from "./useAiDraft";
import { usePaused } from "./usePaused";
import { useStoryTexts } from "./useStoryTexts";

export interface SuggestionsProps {
  campaign: EditorCampaign;
  /** The text of the story field. */
  story: string;
  ai: AiText;
  /** Puts a text into the story field. */
  onUse: (text: string) => void;
  disabled: boolean;
}

/**
 * The story texts that the shelter can use (B-180): the AI draft and the fixed templates, which have only the facts of the
 * shelter. A pause in the typing gives new suggestions and calls no model. A text that is in the field is no suggestion.
 */
export function useStorySuggestions({ campaign, story, ai, onUse }: SuggestionsProps) {
  const { texts, failed } = useStoryTexts(campaign);
  const paused = usePaused(story);
  const [earlier, setEarlier] = useState("");
  const all = [...new Set(ai.story ? [ai.story, ...texts] : texts)];
  const inField = [story.trim(), paused.trim()];

  /** The own text that goes out of the field stays as the earlier text, so no text of the shelter is lost. */
  function put(text: string) {
    if (story.trim() && !all.includes(story.trim())) setEarlier(story);
    onUse(text);
  }

  return {
    waiting: ai.source === "waiting",
    failed: failed || ai.source === "error" || ai.source === "tooMany",
    list: ai.source === "waiting" ? [] : all.filter((text) => !inField.includes(text)),
    earlier: earlier && earlier !== story ? earlier : null,
    put,
  };
}
