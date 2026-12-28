import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { EvidenceList } from "../../components/moderation/EvidenceList";
import { HistoryList } from "../../components/moderation/HistoryList";
import { Reports } from "../../components/moderation/Reports";
import { ShelterItem } from "../../components/moderation/ShelterItem";
import { ProvenanceList } from "../../components/provenance/ProvenanceList";
import { renderIn, text } from "../helpers/renderIn";
import { by } from "../provenance/entries";

afterEach(cleanup);
// 22:26 UTC on 19 December is 06:26 on 20 December in Malaysia (UTC+8), as in the B-84 proof.
const at = "2026-12-19T22:26:00Z";
const file = { uri: "a.pdf", content_type: "application/pdf", has_file: true };
const pages = {
  history: <HistoryList entries={[{ action: "campaign.reject", moderator: "m@x.org", created_at: at, reason: null }]} />,
  evidence: <EvidenceList campaign={{ id: "c", name: { en: "C" }, evidence: [{ ...file, created_at: at }] }} name="C" />,
  reports: <Reports reports={[{ reason: "other", note: null, created_at: at }]} />,
  signUp: <ShelterItem shelter={{ id: "s", name: "S", email: null, signed_up_at: at }} onDone={() => {}} />,
  aiAndApproval: <ProvenanceList entries={[by("moderator_decision", "moderator", "rejected", at)]} />,
};

test.each([
  ["en", "20 December 2026", "19 December 2026"],
  ["ms", "20 Disember 2026", "19 Disember 2026"],
] as const)("in %s, each staff page shows the Malaysia date of an event after 16:00 UTC", (locale, day, utcDay) => {
  for (const [name, page] of Object.entries(pages)) {
    const shown = text(renderIn(locale, page).container);
    expect(shown, name).toContain(day);
    expect(shown, name).not.toContain(utcDay);
    cleanup();
  }
});
