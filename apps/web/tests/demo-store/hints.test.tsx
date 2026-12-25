import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DemoStatusText } from "../../components/demo/DemoStatusText";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { bobby } from "../draft-editor/helpers";
import { seedDemoCampaign } from "../helpers/demoStore";
import { messages, renderIn } from "../new-campaign/helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const parts = { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" };

// No task shows an approved demo campaign in Discover yet, so no text of the demo says that donors see it.
test.each(["en", "ms"] as const)("in %s, the card and the preview of an approved demo campaign do not say that donors see it", (locale) => {
  const t = messages[locale].Shelter;
  const saved = seedDemoCampaign(bobby, { status: "published", parts, locale });
  renderIn(locale, <DemoStatusText status="published" item={saved} />);
  expect(screen.getByText(t.statusHint.approved)).toBeTruthy();
  cleanup();
  renderIn(locale, <DraftEditorPage id={saved.id} />);
  expect(screen.getByRole("status").textContent).toBe(`${t.status.published}${t.statusHint.approved}`);
  expect(document.body.textContent).not.toContain(t.statusHint.published);
});

test("a rejected demo item names the demo moderator, as an approved item does", () => {
  const t = messages.en.Shelter;
  renderIn("en", <DemoStatusText status="rejected" item={{ reason: "No photo." }} />);
  expect(screen.getByText(t.statusHint.notApproved)).toBeTruthy();
  expect(screen.getByText("No photo.")).toBeTruthy();
});
