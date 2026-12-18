import { screen } from "@testing-library/react";

/** The answer of the mocked recordSponsorship, the key in the review URL and the Confirm button. */
export const sponsorship = {
  reference: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80",
  createdAt: "2026-12-18T08:00:00Z",
};
export const ok = { sponsorship };
export const keyInUrl = () => new URLSearchParams(window.location.search).get("key");
export const button = (name = "Confirm simulated sponsorship") => screen.getByRole("button", { name });
