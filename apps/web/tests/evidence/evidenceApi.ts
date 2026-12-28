import { vi } from "vitest";

import { approved, bobbyDraft } from "../own-campaign/helpers";

export const evidencePath = `/api/shelters/${approved.shelterId}/campaigns/${bobbyDraft.id}/evidence`;

/** A PDF file of a test: the browser file, with this size when it is given. */
export function file(name = "estimate.pdf", type = "application/pdf", size?: number) {
  const made = new File(["%PDF-1.4"], name, { type });
  if (size !== undefined) Object.defineProperty(made, "size", { value: size });
  return made;
}

/**
 * The API of the evidence file: a PUT keeps the file and gives the next status of puts (204 after the last one). The
 * status gives saved, or 503 while down. sent: the file of each PUT.
 */
export function evidenceApi(puts: (number | "hold")[] = [], saved = false) {
  const api = { saved, down: false, sent: [] as File[], release: () => {} };
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === `${evidencePath}/status`) return api.down ? new Response(null, { status: 503 }) : Response.json({ saved: api.saved });
    if (url !== evidencePath || init?.method !== "PUT") return Response.json({ id: "p1" }, { status: 201 });
    api.sent.push((init.body as FormData).get("file") as File);
    const next = puts.shift() ?? 204;
    if (next === "hold") await new Promise<void>((done) => (api.release = done));
    const status = next === "hold" ? 204 : next;
    if (status === 204) api.saved = true;
    return new Response(null, { status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return api;
}
