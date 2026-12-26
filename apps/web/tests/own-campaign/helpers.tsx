import { fireEvent, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { DashboardProvider } from "../../components/DashboardContext";
import { ownDashboard } from "../../lib/dashboardScope";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { messages, renderIn } from "../new-campaign/helpers";

export { messages };

/** The dashboard of an approved own shelter: it saves in the API (B-22). */
export const approved = ownDashboard("happy-tails-1a2b3c", { shelter_status: "approved", shelter_reason: null, shelter_place: null });

/** A draft of the API with revision 1 of the template (en). */
export const bobbyDraft: OwnCampaign = {
  id: "bobby-4d5e6f",
  status: "draft",
  created_at: "2026-12-19T07:00:00Z",
  locale: "en",
  facts: {
    animal_name: "Bobby",
    species: "dog",
    age: "3 years",
    care_need: "Surgery on a broken leg",
    target: 1500,
    evidence: { name: "estimate.pdf", type: "application/pdf" },
  },
  revision: {
    number: 1,
    parts: {
      title: "Help Bobby: Surgery on a broken leg",
      story: "Bobby is a dog. Age: 3 years.",
      need: "The funding target is RM 1,500. The money pays for: Surgery on a broken leg",
    },
    created_at: "2026-12-19T07:00:00Z",
  },
};

/** The same campaign with a newer revision and other text. */
export function revised(number: number, title: string): OwnCampaign {
  return { ...bobbyDraft, revision: { ...bobbyDraft.revision, number, parts: { ...bobbyDraft.revision.parts, title } } };
}

export function renderOwn(node: ReactNode, locale: "en" | "ms" = "en") {
  return renderIn(locale, <DashboardProvider value={approved}>{node}</DashboardProvider>);
}

export const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
export const previewTitle = () => within(screen.getByRole("article")).getByRole("heading", { level: 2 }).textContent;
