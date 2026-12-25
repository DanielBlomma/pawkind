import { expect } from "@playwright/test";

import { newDonor } from "../donate/b138/donor";
import { expectSeen } from "./seen";
import type { State } from "./state";
import { memberOf, moderator } from "./users";

const member = memberOf("paws-haven-kl");
const key = "6f1c1b9e-2a49-4a8e-9d0c-1b2f3a4b5c6d";

/** A logged-in user on a page of another role or of an unknown id, and the review with a locked method (B-138 T3). */
export const accessStates: State[] = [
  {
    name: "the review queue for a shelter member",
    path: "/moderation",
    user: member,
    act: (page, t) => expectSeen(page.getByText(t.Moderation.notModerator)),
  },
  {
    name: "the AI and approval history for a donor",
    path: "/provenance/milo-vaccines",
    user: newDonor,
    act: (page, t) => expectSeen(page.getByText(t.Provenance.noAccess)),
  },
  {
    name: "the AI and approval history of an unknown campaign for the moderator",
    path: "/provenance/no-such-campaign",
    user: moderator,
    act: (page, t) => expectSeen(page.getByText(t.Provenance.noAccess)),
  },
  ...["campaigns/no-such-campaign", "shelters/no-such-shelter"].map(
    (id): State => ({
      name: "the audit history of an unknown id for the moderator",
      path: `/moderation/${id}`,
      user: moderator,
      act: (page, t) => expectSeen(page.getByText(t.Moderation.historyNotFound)),
    }),
  ),
  {
    name: "the review of an earlier push, with a locked method",
    path: `/campaigns/milo-vaccines/donate/review?amount=20&method=card&key=${key}`,
    act: async (page, t) => {
      await expect(page.getByRole("radio", { name: t.Donate.methodCard })).toBeChecked();
      await expectSeen(page.getByRole("main").getByText(t.Donate.methodCard, { exact: true }));
      await expect(page.getByRole("radio", { name: t.Donate.methodQr })).toBeDisabled();
    },
  },
];
