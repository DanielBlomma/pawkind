import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ProvenanceList } from "../../components/provenance/ProvenanceList";
import { renderIn } from "../helpers/renderIn";
import { ai, by, lines, t } from "./entries";

afterEach(cleanup);

test("an update approval and a timed-out AI draft in Malay", () => {
  const entries = [ai("timed_out", null, "2026-12-19T03:00:00Z"), by("update_approval", "member", "approved", "2026-12-19T04:00:00Z")];
  const { container } = renderIn("ms", <ProvenanceList entries={entries} />);
  expect(lines(container)).toEqual([
    ["AI menulis draf teks kempen", "19 Disember 2026, 11:00 (waktu Malaysia)", "Dihentikan: terlalu lama", "Tiada model direkodkan"],
    ["Pusat perlindungan meluluskan berita kemajuan", "19 Disember 2026, 12:00 (waktu Malaysia)", "Diluluskan", "Seorang ahli pusat perlindungan"],
  ]);
});

test("an empty history says what will show", () => {
  const { container } = renderIn("en", <ProvenanceList entries={[]} />);
  expect(container.textContent).toBe(t.empty);
});
