import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewStatus } from "../../components/login/ReviewStatus";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";

afterEach(cleanup);

test.each([
  ["en", "waiting_for_review", null, en.Shelter.waiting],
  ["en", "approved", null, en.Shelter.approved],
  ["ms", "approved", null, ms.Shelter.approved],
  ["en", "rejected", "No vet <b>x</b>", en.Shelter.rejected],
  ["ms", "rejected", "No vet <b>x</b>", ms.Shelter.rejected],
] as const)("in %s, the status %s shows as text", (locale, status, reason, title) => {
  const { container } = renderIn(locale, <ReviewStatus review={{ shelter_status: status, shelter_reason: reason, shelter_place: null }} />);
  expect(container.querySelector(".pk-status__title")?.textContent).toBe(title);
  expect(container.querySelector("svg[data-icon]")).not.toBeNull();
  if (reason) expect(screen.getByText(`${locale === "en" ? "Reason" : "Sebab"}: ${reason}`)).toBeTruthy();
  expect(container.querySelector("b")).toBeNull();
});
