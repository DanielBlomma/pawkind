// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

import { POST } from "../../app/api/events/route";
import { stub } from "../shelter-page/forwardStub";
import { countedBody, limit, mostRead, post } from "./stream";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

const event = { kind: "click", campaignId: "milo-vaccines", session: "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b" };
/** A correct event with spaces after it, so that only the size can refuse it. */
const padded = (size: number) => JSON.stringify(event).padEnd(size);

test("an event above 6 MB with no Content-Length gives 204, and the code stops at the limit", async () => {
  const { body, count } = countedBody(5 * limit);
  expect((await POST(post("/api/events", body))).status).toBe(204);
  expect(count.read).toBeGreaterThan(limit);
  expect(count.read).toBeLessThanOrEqual(mostRead);
});

test("an event of 6 MB goes to the API, and with one byte more it is lost", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  expect((await POST(post("/api/events", new Blob([padded(limit + 1)]).stream()))).status).toBe(204);
  expect(fetchMock).not.toHaveBeenCalled();
  expect((await POST(post("/api/events", new Blob([padded(limit)]).stream()))).status).toBe(204);
  expect(fetchMock).toHaveBeenCalledOnce();
});

test("an event with a Content-Length above 6 MB gives 204, and the code does not read the body", async () => {
  const { body, count } = countedBody(limit + 1);
  expect((await POST(post("/api/events", body, { "content-length": String(limit + 1) }))).status).toBe(204);
  expect(count.read).toBe(0);
});
