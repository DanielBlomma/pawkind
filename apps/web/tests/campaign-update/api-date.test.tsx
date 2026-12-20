import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), publish: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/ownUpdateActions", () => ({ publishOwnUpdate: mocks.publish }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { formatDate, malaysiaDate } from "../../lib/date";
import { toPreview } from "./form";
import { renderOwn } from "./own";

// A browser in UTC: before the change, the preview used its date and not the date that the API keeps (B-32).
process.env.TZ = "UTC";
afterEach(() => (cleanup(), vi.useRealTimers()));

test.each([
  ["2026-12-19T15:59:59Z", "2026-12-19"],
  ["2026-12-19T16:00:00Z", "2026-12-20"],
  ["2026-12-19T17:30:00Z", "2026-12-20"],
])("at %s the Malaysia date is %s", (moment, date) => {
  expect(malaysiaDate(new Date(moment))).toBe(date);
});

test("the preview of an approved own shelter shows the Malaysia date, as the API keeps it", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T17:30:00Z"));
  renderOwn("en");
  await toPreview("en", "Bella walks.");
  expect(screen.getByRole("listitem").querySelector("time")?.getAttribute("dateTime")).toBe("2026-12-20");
  expect(screen.getByRole("listitem").textContent).toContain(formatDate("2026-12-20", "en"));
});
