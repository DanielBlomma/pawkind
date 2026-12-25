import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { TabEditor } from "../../components/draftEditor/TabEditor";
import { textQueue } from "../../components/draftEditor/textQueue";
import * as store from "../../lib/demo/demoCampaigns";
import { bobby } from "../draft-editor/helpers";
import { renderIn } from "../new-campaign/helpers";
import { later } from "../shelter-page/later";
import { leave } from "./leave";

beforeEach(() => sessionStorage.clear());
afterEach(() => (cleanup(), vi.restoreAllMocks()));

test("a slow first save of step 3 does not change the address of the next page", async () => {
  const slow = later({ ...bobby, id: "b", status: "draft" as const, createdAt: "" });
  vi.spyOn(store, "saveDemoCampaign").mockReturnValue(slow.promise);
  history.replaceState(null, "", "/en/shelters/new");
  const props = { queue: textQueue(), edits: {}, setEdits: () => {}, errors: {}, showErrors: () => {}, onBack: () => {} };
  renderIn("en", <TabEditor campaign={{ ...bobby, id: "b" }} {...props} />);
  await vi.waitFor(() => expect(store.saveDemoCampaign).toHaveBeenCalled());
  await leave(slow.answer);
});
