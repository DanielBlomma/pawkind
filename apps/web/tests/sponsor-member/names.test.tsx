import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { SponsorConfirmationPage } from "../../components/SponsorConfirmationPage";
import { saveSponsorship } from "../../lib/sponsorship";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { apiViews, member, rows } from "./list";

const ref = "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80";
beforeEach(() => void saveSponsorship(ref, { campaignIds: ["milo-vaccines", member.id], amount: 100 }));
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

test("the ms confirmation shows the original name of a member campaign with lang en", () => {
  renderIn("ms", <SponsorConfirmationPage reference={ref} views={apiViews} />);
  expect(rows().slice(-6, -2)).toEqual(["Vaksin untuk Milo – Paws Haven KL", "RM 50", "Help Kiki see – Happy Tails", "RM 50"]);
  expect(screen.getByText("Help Kiki see").getAttribute("lang")).toBe("en");
  expect(document.querySelectorAll("[lang]")).toHaveLength(1);
});

test.each([["en", en], ["ms", ms]] as const)("in %s, a name that the API does not give shows a text, never the id", (locale, m) => {
  const { container } = renderIn(locale, <SponsorConfirmationPage reference={ref} />);
  expect(rows().slice(-4)).toEqual([m.Sponsors.nameMissing, "RM 50", m.Sponsors.total, "RM 100"]);
  expect(container.textContent).toContain(ref);
  expect(container.textContent).not.toContain(member.id);
});
