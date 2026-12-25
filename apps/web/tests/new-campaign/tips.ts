import { screen } from "@testing-library/react";

import { messages } from "./helpers";

/** The region "Photo tips Suggestion" of step 1, or null. */
export function tips(locale: "en" | "ms") {
  const t = messages[locale].PhotoTips;
  return screen.queryByRole("region", { name: `${t.title} ${t.suggestion}` });
}

/** The text of the live region of the tips. */
export const announced = () => document.querySelector("form [aria-live='polite']")?.textContent;

/** The one text that a screen reader hears for a photo: the file name, then the tips in their sequence. */
export function announcement(locale: "en" | "ms", name: string) {
  const t = messages[locale].PhotoTips;
  return t.announce.replace("{name}", name).replace("{tips}", Object.values(t.tips).join(" "));
}
