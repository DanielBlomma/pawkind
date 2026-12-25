import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { demoCampaigns } from "../helpers/demoStore";
import { button, description } from "../new-campaign/helpers";
import { area, bobby, messages, openEditor } from "./helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

for (const locale of ["en", "ms"] as const) {
  const { DraftEditor: t, NewCampaign } = messages[locale];

  test.each([t.send, NewCampaign.save])(`in ${locale}, an empty part gives an error, and "%s" keeps nothing`, (name) => {
    const saved = openEditor(locale);
    fireEvent.change(area(t.parts.story), { target: { value: "  " } });
    fireEvent.click(button(name));
    expect(screen.getByRole("alert").textContent).toContain(t.errors.required.story);
    expect(description(area(t.parts.story))).toContain(t.errors.required.story);
    expect(area(t.parts.story).getAttribute("aria-invalid")).toBe("true");
    expect(demoCampaigns()).toEqual([saved]);
  });

  test(`in ${locale}, a template text above 1,000 characters gives an error and stays`, () => {
    const saved = openEditor(locale, { ...bobby, careNeed: "x".repeat(1000) });
    const before = area(t.parts.title).value;
    expect(before.length).toBeGreaterThan(1000);
    fireEvent.click(button(t.send));
    const error = t.errors.tooLong.title.replace("{max, number}", "1,000");
    expect(description(area(t.parts.title))).toContain(error);
    expect(area(t.parts.title).value).toBe(before);
    expect(demoCampaigns()).toEqual([saved]);
  });
}
