import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { seedDemoCampaign } from "../helpers/demoStore";
import { renderIn } from "../new-campaign/helpers";
import { area, bobby, messages, openEditor } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const parts = { title: "A new leg", story: "Bobby likes walks.", need: "The vet bill." };

for (const locale of ["en", "ms"] as const) {
  const { DraftEditor: t, AiDraft } = messages[locale];

  test(`in ${locale}, only a draft with no saved text has the label Template draft`, () => {
    openEditor(locale);
    expect(screen.getByText(AiDraft.template.title)).toBeTruthy();
    cleanup();
    const saved = seedDemoCampaign(bobby, { parts, locale });
    renderIn(locale, <DraftEditorPage id={saved.id} />);
    expect(area(t.parts.story).value).toBe(parts.story);
    expect(screen.queryByText(AiDraft.template.title)).toBeNull();
  });

  test(`in ${locale}, an empty part gives no empty element in the preview`, () => {
    openEditor(locale);
    for (const part of ["title", "story", "need"] as const) fireEvent.change(area(t.parts[part]), { target: { value: " " } });
    const texts = Array.from(screen.getByRole("article").querySelectorAll("p, h2, h3"), (element) => element.textContent);
    expect(texts).not.toContain("");
    expect(screen.getByRole("article").querySelector("h2")).toBeNull();
  });
}
