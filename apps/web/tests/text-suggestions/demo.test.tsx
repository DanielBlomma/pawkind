import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { openEditor } from "../draft-editor/helpers";
import { messages } from "../new-campaign/helpers";
import { panelOf, paused, templates, type Loc } from "./panel";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(cleanup);
const own = "Bobby came to us in the rain.";
const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)));

test.each(["en", "ms"] as Loc[])("in %s, a pause in the typing gives a new suggestion, and the live region says it", async (locale) => {
  const { warm, standard } = templates[locale];
  openEditor(locale);
  const { t, type, list, live } = panelOf(locale);
  expect(list()).toEqual([warm]);
  type(own);
  await wait(500);
  type(`${own} `);
  await wait(700);
  expect(list()).toEqual([warm]);
  await waitFor(() => expect(list()).toEqual([warm, standard]), paused);
  expect(live()).toBe(`${t.announce} ${warm} ${standard}`);
});

test.each(["en", "ms"] as Loc[])("in %s, one push puts the text into the field and the preview, and the shelter gets its own text back", async (locale) => {
  const { warm } = templates[locale];
  openEditor(locale);
  const { story, type, list, use, back } = panelOf(locale);
  expect(back()).toBeNull();
  type(own);
  use(warm);
  expect([story().value, document.activeElement]).toEqual([warm, story()]);
  expect(within(screen.getByRole("article")).getByText(warm)).toBeTruthy();
  expect(list()).not.toContain(warm);
  await screen.findByText(messages[locale].DraftEditor.saveStatus.saved, undefined, paused);

  type(`${warm} Bobby runs.`);
  act(() => back()!.click());
  expect(story().value).toBe(own);
  act(() => back()!.click());
  expect(story().value).toBe(`${warm} Bobby runs.`);
});
