import { vi } from "vitest";

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => ({}) }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { ownDashboard } from "../../lib/dashboardScope";
import { messages, renderIn } from "../new-campaign/helpers";

afterEach(cleanup);

const waiting = ownDashboard("happy-tails-3f9a1c", { shelter_status: "waiting_for_review", shelter_reason: null, shelter_place: null });

test.each(["en", "ms"] as const)("in %s, a new shelter sees its name, the status in text and why it cannot publish", (locale) => {
  const t = messages[locale].Shelter;
  const review = { shelter_status: "waiting_for_review", shelter_reason: null, shelter_place: null } as const;
  const dashboard = { dashboard: waiting, shelter: { name: "Happy Tails" }, donations: {}, email: "a@example.org", review };
  renderIn(locale, <ShelterDashboard {...dashboard} />);
  expect(document.querySelector(".shelter-name")?.textContent?.trim()).toBe("Happy Tails");
  const status = screen.getByRole("status");
  expect(status.textContent).toContain(t.waiting);
  expect(status.textContent).toContain(t.waitingText);
  // An empty dashboard: no campaign card.
  expect(document.querySelectorAll(".browse-list li")).toHaveLength(0);
});

test("an approved shelter sees Approved, not Waiting for review (B-26)", () => {
  const review = { shelter_status: "approved", shelter_reason: null, shelter_place: null } as const;
  const dashboard = { dashboard: ownDashboard("happy-tails-3f9a1c", review), shelter: { name: "Happy Tails" }, donations: {} };
  renderIn("en", <ShelterDashboard {...dashboard} email="a@example.org" review={review} />);
  expect(screen.getByRole("status").textContent).toContain(messages.en.Shelter.approved);
  expect(screen.queryByText(messages.en.Shelter.waiting)).toBeNull();
});
