import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));

import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { demoCampaigns } from "../helpers/demoStore";
import { area, messages, openEditor } from "./helpers";

beforeEach(() => {
  localStorage.clear();
  mocks.push.mockClear();
});
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the shelter edits each part, sees the preview, then sends it to the moderator", async (locale) => {
  const t = messages[locale].DraftEditor;
  const saved = openEditor(locale);
  fireEvent.change(area(t.parts.title), { target: { value: "A new leg for Bobby" } });
  fireEvent.change(area(t.parts.story), { target: { value: "Bobby likes walks." } });
  fireEvent.change(area(t.parts.need), { target: { value: "The vet bill." } });
  fireEvent.click(screen.getByRole("button", { name: t.preview }));
  const article = screen.getByRole("article");
  expect(within(article).getByRole("heading").textContent).toBe("A new leg for Bobby");
  expect(article.textContent).toContain("Bobby likes walks.");
  expect(screen.getByText(t.previewIntroSend)).toBeTruthy();
  expect(demoCampaigns()[0].status).toBe("draft");

  const send = screen.getByRole("button", { name: t.send });
  fireEvent.click(send);
  fireEvent.click(send);
  const parts = { title: "A new leg for Bobby", story: "Bobby likes walks.", need: "The vet bill." };
  await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1));
  expect(demoCampaigns()).toEqual([{ ...saved, status: "waiting", locale, parts }]);
  expect(mocks.push).toHaveBeenCalledWith(`/${locale}/shelters/demo`);
  // The page shows the sent campaign with its status until the dashboard opens.
  expect(screen.getByRole("status").textContent).toContain(messages[locale].Shelter.status.waiting);
});
