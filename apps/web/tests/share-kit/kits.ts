import { screen } from "@testing-library/react";

import en from "../../messages/en.json";

/** The heading of each card of the dashboard, and true when the card has the Share kit. */
export const kits = () =>
  screen.getAllByRole("listitem").map((card) => {
    const summary = card.querySelector("details.share-kit summary")?.textContent;
    return [card.querySelector("h3")?.textContent, summary === en.ShareKit.title];
  });
