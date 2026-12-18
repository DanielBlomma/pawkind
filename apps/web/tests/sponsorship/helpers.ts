import { screen } from "@testing-library/react";

import { parseSponsorships, sponsorshipsKey } from "../../lib/sponsorship";

export { campaignViews } from "../../lib/campaigns";
export { sponsorOpportunities } from "../../lib/sponsorship";
export { default as en } from "../../messages/en.json";
export { default as ms } from "../../messages/ms.json";
export { renderIn, text } from "../helpers/renderIn";

/** Shared helpers of the sponsorship tests. */
export const storedSponsorships = () => Object.values(parseSponsorships(sessionStorage.getItem(sponsorshipsKey)));
export const cents = (values: number[]) => values.reduce((sum, value) => sum + Math.round(value * 100), 0);
export const checkboxes = () => screen.getAllByRole("checkbox") as HTMLInputElement[];
