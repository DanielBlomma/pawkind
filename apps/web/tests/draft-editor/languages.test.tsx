import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { decideDemo } from "../../lib/demo/demoActions";
import { addDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { renderIn } from "../new-campaign/helpers";
import { bobby, messages } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const parts = { title: "Kaki baru untuk Bobby", story: "Bobby suka berjalan.", need: "Bil doktor haiwan." };

/** English facts, a rejected Malay text. */
async function rejected() {
  const saved = await addDemoCampaign(bobby, "en");
  await sendDemoCampaign(saved.id, parts, "ms");
  await decideDemo("campaigns", saved.id, { status: "rejected", reason: "No.", reasonLocale: "en" });
  return saved;
}

test("the editor marks the facts with the language of the facts, not of the sent text", async () => {
  const saved = await rejected();
  renderIn("en", <DraftEditorPage id={saved.id} />);
  const careNeed = screen.getAllByText(bobby.careNeed).filter((node) => node.tagName === "DD");
  expect(careNeed.length).toBeGreaterThan(0);
  expect(careNeed.map((n) => n.getAttribute("lang"))).toEqual(careNeed.map(() => "en"));
});

test("the preview marks the text with its language, and the photo description keeps the page language", async () => {
  const saved = await rejected();
  renderIn("en", <DraftEditorPage id={saved.id} />);
  fireEvent.click(screen.getByRole("button", { name: messages.en.DraftEditor.preview }));
  expect(screen.getByRole("heading", { name: parts.title }).getAttribute("lang")).toBe("ms");
  expect(screen.getByText(parts.story).getAttribute("lang")).toBe("ms");
  const photo = screen.getByRole("img", { name: messages.en.NewCampaign.photoAlt.replace("{animal}", "Bobby") });
  expect(photo.closest("[lang]")?.getAttribute("lang")).not.toBe("ms");
});
