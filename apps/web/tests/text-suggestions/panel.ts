import { fireEvent, screen, within } from "@testing-library/react";

import { area } from "../draft-editor/helpers";
import { messages } from "../new-campaign/helpers";

export const templates = {
  en: { warm: "Meet Bobby, a dog. Age: 3 years.", standard: "Bobby is a dog. Age: 3 years." },
  ms: { warm: "Kenali Bobby, seekor anjing. Umur: 3 years.", standard: "Bobby ialah seekor anjing. Umur: 3 years." },
};
export type Loc = keyof typeof templates;
/** The pause of the typing is 1 s, so a wait for a suggestion needs more than the default time. */
export const paused = { timeout: 3000 };

/** The panel of the text suggestions, its texts and the story field. */
export function panelOf(locale: Loc) {
  const { TextSuggestions: t, DraftEditor } = messages[locale];
  const panel = within(screen.getByRole("region", { name: `${t.title} ${DraftEditor.suggestion}` }));
  const story = () => area(DraftEditor.parts.story);
  return {
    t,
    panel,
    story,
    type: (value: string) => fireEvent.change(story(), { target: { value } }),
    list: () => panel.queryAllByRole("listitem").map((item) => item.querySelector("p")?.textContent),
    live: () => document.querySelector(".text-suggestions [aria-live=polite]")?.textContent?.trim(),
    /** Pushes the button of the suggestion with this text. */
    use: (text: string) => fireEvent.click(within(panel.getAllByRole("listitem").find((item) => item.textContent?.includes(text))!).getByRole("button")),
    back: () => panel.queryByRole("button", { name: t.back }),
  };
}
