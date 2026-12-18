import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));

import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { newCampaignsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { area, messages, openEditor } from "./helpers";

beforeEach(() => {
  sessionStorage.clear();
  mocks.push.mockClear();
});
afterEach(cleanup);

test.each(["en", "ms"] as const)("in %s, the shelter edits each part, sees the preview, then approves and publishes", (locale) => {
  const t = messages[locale].DraftEditor;
  const saved = openEditor(locale);
  fireEvent.change(area(t.parts.title), { target: { value: "A new leg for Bobby" } });
  fireEvent.change(area(t.parts.story), { target: { value: "Bobby likes walks." } });
  fireEvent.change(area(t.parts.need), { target: { value: "The vet bill." } });
  fireEvent.click(screen.getByRole("button", { name: t.preview }));
  const article = screen.getByRole("article");
  expect(within(article).getByRole("heading").textContent).toBe("A new leg for Bobby");
  expect(article.textContent).toContain("Bobby likes walks.");
  expect(sessionStorage.getItem(newCampaignsKey)).not.toContain("published");

  fireEvent.click(screen.getByRole("button", { name: t.approve }));
  const [stored] = parseNewCampaigns(sessionStorage.getItem(newCampaignsKey));
  const parts = { title: "A new leg for Bobby", story: "Bobby likes walks.", need: "The vet bill." };
  expect(stored).toEqual({ ...saved, status: "published", parts });
  expect(mocks.push).toHaveBeenCalledWith(`/${locale}/shelters/demo`);
});
