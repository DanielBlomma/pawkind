import { beforeEach, expect, test, vi } from "vitest";

import { forward } from "../../lib/apiForward";
import { stub } from "./forwardStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

const put = (origin?: string, type = "multipart/form-data; boundary=x") =>
  new Request("http://web.test/api/x", {
    method: "PUT",
    headers: { host: "web.test", "content-type": type, ...(origin ? { origin } : {}) },
    body: "--x--",
  });

test("a change keeps its Content-Type with the multipart boundary and its body", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  const result = await forward(put("http://web.test"), "/shelters/a/page/photo");
  expect(result.status).toBe(204);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("http://api.test/shelters/a/page/photo");
  expect(new Headers(init?.headers).get("content-type")).toBe("multipart/form-data; boundary=x");
  expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe("--x--");
});

test("a change from another origin or with no origin gives 403 and does not call the API", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  expect((await forward(put("https://attacker.example"), "/shelters/a/page/about")).status).toBe(403);
  expect((await forward(put(), "/shelters/a/page/about")).status).toBe(403);
  expect(fetchMock).not.toHaveBeenCalled();
});
