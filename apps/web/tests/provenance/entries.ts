import type { ProvenanceEntry } from "../../lib/provenance";
import en from "../../messages/en.json";

export const t = en.Provenance;
/** A member or moderator id of the API. The page must never show it. */
export const id = "0b6f7c1e-0000-4000-8000-000000000001";

export const ai = (status: ProvenanceEntry["status"], model: string | null, at: string): ProvenanceEntry => ({
  type: "ai_draft",
  status,
  model_version: model,
  at,
  approved_by: null,
});

export const by = (type: ProvenanceEntry["type"], role: "member" | "moderator", status: ProvenanceEntry["status"], at: string) =>
  ({ type, status, model_version: null, at, approved_by: { role, id } }) as ProvenanceEntry;

/** Each item of the list: the first line (what occurred) and the texts of its dd elements. */
export const lines = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("ol > li"), (li) => [
    li.querySelector(".provenance-what")?.textContent,
    ...Array.from(li.querySelectorAll("dd"), (dd) => dd.textContent),
  ]);
