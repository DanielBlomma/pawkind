import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ShelterDashboard } from "../../components/ShelterDashboard";
import { approved, bobbyDraft } from "../own-campaign/helpers";
import { renderIn } from "../new-campaign/helpers";
import { kits } from "./kits";

afterEach(cleanup);

test("on the dashboard of a member, a published API campaign has the Share kit, and a draft or one in review has none", () => {
  const own = [
    { ...bobbyDraft, id: "a", status: "published" as const },
    { ...bobbyDraft, id: "b", status: "in_review" as const },
    { ...bobbyDraft, id: "c", status: "rejected" as const },
    bobbyDraft,
  ];
  const props = { dashboard: approved, shelter: { name: "Tails" }, donations: {}, review: approved.review! };
  renderIn("en", <ShelterDashboard {...props} email="a@example.org" own={own} />);
  expect(kits().map(([, kit]) => kit)).toEqual([true, false, false, false]);
});
