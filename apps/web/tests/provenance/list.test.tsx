import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ProvenanceList } from "../../components/provenance/ProvenanceList";
import { renderIn } from "../helpers/renderIn";
import { ai, by, id, lines, t } from "./entries";

afterEach(cleanup);
const at = (date: string, time: string) => `${date}, ${time} (Malaysia time)`;

test("each entry in the API order, in plain words, with the model or the role and never the id", () => {
  const entries = [
    ai("succeeded", "gpt-5-mini", "2026-12-18T15:59:00Z"),
    ai("queued", null, "2026-12-18T16:30:00Z"),
    ai("running", null, "2026-12-18T16:31:00Z"),
    ai("failed", null, "2026-12-18T16:32:00Z"),
    by("revision_approval", "member", "approved", "2026-12-19T01:05:00Z"),
    by("moderator_decision", "moderator", "rejected", "2026-12-19T02:00:00Z"),
  ];
  const { container } = renderIn("en", <ProvenanceList entries={entries} />);
  expect(lines(container)).toEqual([
    [t.what.ai_draft, at("18 December 2026", "23:59"), "Done", "gpt-5-mini"],
    // 16:30 UTC is 00:30 of the next day in Malaysia.
    [t.what.ai_draft, at("19 December 2026", "00:30"), "Waiting", t.noModel],
    [t.what.ai_draft, at("19 December 2026", "00:31"), "Running", t.noModel],
    [t.what.ai_draft, at("19 December 2026", "00:32"), "Failed", t.noModel],
    [t.what.revision_approval, at("19 December 2026", "09:05"), "Approved", t.roles.member],
    [t.what.moderator_decision, at("19 December 2026", "10:00"), "Rejected", t.roles.moderator],
  ]);
  expect(container.textContent).not.toContain(id);
});
