import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { HistoryList } from "../../components/moderation/HistoryList";
import { renderIn } from "../helpers/renderIn";
import { t } from "./helpers";

afterEach(cleanup);
const entry = (action: string, moderator: string, day: string, reason: string | null) =>
  ({ action: `campaign.${action}`, moderator, created_at: `2026-12-${day}T23:30:00Z`, reason });
const [old, latest] = [entry("approve", "a@x.org", "16", null), entry("reject", "b@x.org", "18", "No <b>vet</b>")];

test("each line shows the date, the moderator, the action and the reason as plain text", () => {
  const { container } = renderIn("en", <HistoryList entries={[latest, old]} />);
  const dds = (li: Element) => Array.from(li.querySelectorAll("dd"), (dd) => dd.textContent);
  const lines = Array.from(container.querySelectorAll("ol > li"), dds);
  expect(lines).toEqual([
    ["18 December 2026", "b@x.org", t.actions.campaign.reject, "No <b>vet</b>"],
    ["16 December 2026", "a@x.org", t.actions.campaign.approve, t.noReason],
  ]);
  expect(container.querySelector("b")).toBeNull();
});

test("an empty history shows a clear text", () => {
  renderIn("ms", <HistoryList entries={[]} />);
  expect(screen.getByText("Belum ada keputusan.")).toBeTruthy();
});
