import { test } from "./b15t";
import { checkNoClaim } from "./b15t-k4";

const card = (name: string, shelter: string, progress: string) =>
  ["Demo", name, shelter, "Your simulated amount", "RM 250", "Public progress of the campaign", progress];

test("/en/sponsors/dashboard shows only the amount and the progress and makes no impact claim", async ({ page }) => {
  await checkNoClaim(page, "en", [
    "Your sponsor dashboard",
    "Simulated sponsorship – no real money moves",
    "Simulated",
    "You do not need an account or a company name. This demo never asks for card details.",
    "Each campaign shows the amount of your simulated sponsorships and its public progress. Your sponsorships do not change this progress.",
    "Illustrative – not verified impact",
    ...card("Vaccines for Milo", "Paws Haven KL", "RM 120 raised of RM 500 (24%)"),
    ...card("A safe place for Lucky", "Johor Furry Friends", "RM 300 raised of RM 1,200 (25%)"),
    "Sponsor more campaigns",
  ], "Illustrative – not verified impact",
  /\b(help(ed|s)?|sav(ed|es)|fed|feeds?|vaccinated|rescued|lives|meals?|difference|thanks to you|you (provided|funded|paid)|impact|verified)\b/i);
});
