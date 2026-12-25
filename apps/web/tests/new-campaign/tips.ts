import { screen } from "@testing-library/react";

import { messages } from "./helpers";

/** The region "Photo tips Suggestion" of step 1, or null. */
export function tips(locale: "en" | "ms") {
  const t = messages[locale].PhotoTips;
  return screen.queryByRole("region", { name: `${t.title} ${t.suggestion}` });
}
