import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { photoTips } from "../../lib/photoTips";
import { messages, openEditor } from "./helpers";

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, each of the three or fewer tips has a text", (locale) => {
  expect(photoTips.length).toBeGreaterThan(0);
  expect(photoTips.length).toBeLessThanOrEqual(3);
  expect(Object.keys(messages[locale].DraftEditor.tips)).toEqual([...photoTips]);
});

test.each(["en", "ms"] as const)("in %s, the tips have no control and do not block Preview", (locale) => {
  const t = messages[locale].DraftEditor;
  openEditor(locale);
  const tips = screen.getByRole("region", { name: `${t.tipsTitle} ${t.suggestion}` });
  expect(within(tips).queryAllByRole("button")).toEqual([]);
  expect(within(tips).queryAllByRole("textbox")).toEqual([]);
  expect(within(tips).queryAllByRole("link")).toEqual([]);
  expect((screen.getByRole("button", { name: t.preview }) as HTMLButtonElement).disabled).toBe(false);
});
