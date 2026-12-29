// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

import { forward } from "../../lib/apiForward";
import { stub } from "../shelter-page/forwardStub";
import { countedBody, limit, mostRead, post } from "./stream";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

const path = "/species/suggestion";
const send = (body: BodyInit, headers?: Record<string, string>) => forward(post(`/api${path}`, body, headers), path);

test("a body above 6 MB with no Content-Length gives 413, and the code stops at the limit", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  const { body, count } = countedBody(5 * limit);
  const result = await send(body);
  expect([result.status, await result.json()]).toEqual([413, { detail: "Too large" }]);
  expect(count.read).toBeGreaterThan(limit);
  expect(count.read).toBeLessThanOrEqual(mostRead);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("one byte above 6 MB gives 413", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  expect((await send(countedBody(limit + 1).body)).status).toBe(413);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("exactly 6 MB in many chunks goes to the API with the same bytes and the same Content-Type", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  const type = "multipart/form-data; boundary=x";
  expect((await send(countedBody(limit).body, { "content-type": type })).status).toBe(204);
  const init = fetchMock.mock.calls[0][1];
  expect(new Headers(init?.headers).get("content-type")).toBe(type);
  const same = await new Response(countedBody(limit).body).arrayBuffer();
  expect(Buffer.from(init?.body as ArrayBuffer).equals(Buffer.from(same))).toBe(true);
});
