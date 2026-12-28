import { fireEvent, screen, within } from "@testing-library/react";

import type { Locale } from "../../i18n/routing";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

const messages = { en, ms };

/** Selects the type of help "medical", then gives the card of a campaign in the full list and in "Recommended for you". */
export function cardsOf(page: Locale, name: string) {
  const t = messages[page];
  fireEvent.change(screen.getByRole("combobox", { name: t.Browse.causeLabel }), { target: { value: "medical" } });
  const recommended = within(screen.getByRole("region", { name: t.Sponsors.recommendedTitle }));
  return {
    full: screen.getByRole("checkbox", { name }).closest("li") as HTMLElement,
    recommended: recommended.getByRole("heading", { name }).closest("li") as HTMLElement,
  };
}
