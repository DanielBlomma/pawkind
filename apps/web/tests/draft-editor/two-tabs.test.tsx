import { act, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { saveDemoCampaign } from "../../lib/demo/demoCampaigns";
import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { demoCampaigns, seedDemoCampaign } from "../helpers/demoStore";
import { button, renderIn } from "../new-campaign/helpers";
import { area, bobby, messages, openEditor } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

test("a save in another tab with English text does not change the Malay text or its language in this tab", async () => {
  const t = messages.ms.DraftEditor;
  const saved = openEditor("ms");
  fireEvent.change(area(t.parts.story), { target: { value: "Bobby suka berjalan." } });
  await act(() => saveDemoCampaign(saved, { title: "Help Bobby", story: "Bobby is a dog.", need: "Surgery" }, "en"));
  expect(area(t.parts.story).value).toBe("Bobby suka berjalan.");
  expect(area(t.parts.story).lang).toBe("ms");
  fireEvent.click(button(t.send));
  await waitFor(() => expect(demoCampaigns()[0].status).toBe("waiting"));
  expect(demoCampaigns()[0]).toMatchObject({ locale: "ms", parts: { story: "Bobby suka berjalan." } });
});

test("a Malay text that the shelter changes on the English page keeps its language", async () => {
  const t = messages.en.DraftEditor;
  const saved = seedDemoCampaign(bobby, { parts: { title: "Bantu Bobby", story: "Bobby.", need: "Bil." }, locale: "ms" });
  renderIn("en", <DraftEditorPage id={saved.id} />);
  fireEvent.change(area(t.parts.need), { target: { value: "Bil doktor haiwan." } });
  fireEvent.click(button(t.send));
  await waitFor(() => expect(demoCampaigns()[0].status).toBe("waiting"));
  expect(demoCampaigns()[0]).toMatchObject({ locale: "ms", parts: { need: "Bil doktor haiwan." } });
});
