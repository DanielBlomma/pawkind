import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { CampaignUpdates } from "../../components/CampaignUpdates";
import { formatDate } from "../../lib/date";
import { demoKey } from "../../lib/demo/demoStore";
import { messages, renderIn } from "../new-campaign/helpers";

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const fixture = [{ key: "2026-12-10", date: "2026-12-10", text: "Fixture update" }];
const store = (updates: object[]) => localStorage.setItem(demoKey, JSON.stringify({ updates }));

test.each(["en", "ms"] as const)("in %s, a published update shows first with its date, as plain text", (locale) => {
  const html = '<a href="https://example.com">Click</a><img src=x onerror="alert(1)">';
  store([
    { id: "a", campaignId: "milo-vaccines", date: "2026-12-17", text: html, photo: "data:image/jpeg;base64,AAAA", status: "published" },
    { id: "b", campaignId: "coco-food", date: "2026-12-17", text: "Other campaign", status: "published" },
  ]);
  renderIn(locale, <CampaignUpdates campaignId="milo-vaccines" fixture={fixture} />);
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(items[0].querySelector("time")?.textContent).toBe(formatDate("2026-12-17", locale));
  expect(items[0].querySelector("p")?.textContent).toBe(html);
  expect(items[0].querySelector("a")).toBeNull();
  expect(items[0].querySelectorAll("img")).toHaveLength(1);
  expect(screen.getByRole("img").getAttribute("alt")).toBe(messages[locale].Campaign.updatePhotoAlt);
  expect(items[1].textContent).toContain("Fixture update");
  expect(screen.getByRole("heading").id).toBe("updates");
});
