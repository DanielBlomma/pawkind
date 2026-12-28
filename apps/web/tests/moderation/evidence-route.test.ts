import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { GET } from "../../app/api/moderation/campaigns/[campaign]/evidence/route";
import { answer, stub } from "../shelter-page/forwardStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const get = (campaign: string) => GET(new Request("http://web.test/api/x"), { params: Promise.resolve({ campaign }) });

/** B-156: the browser saves the file, and no cache keeps it. */
test("the route gives the file of the API with its safe headers, and no other header", async () => {
  const safe = {
    "cache-control": "private, no-store",
    "content-disposition": 'attachment; filename="evidence.pdf"',
    "content-security-policy": "default-src 'none'; sandbox",
    "content-type": "application/pdf",
    "x-content-type-options": "nosniff",
  };
  const fetchMock = stub(answer({ ...safe, "set-cookie": "a=b" }));
  const result = await get("kiki 1");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/moderation/campaigns/kiki%201/evidence");
  expect(Object.fromEntries(result.headers)).toEqual(safe);
  expect(result.status).toBe(200);
});

test("the route keeps the refusal of the API, and .. does not change the path", async () => {
  const fetchMock = stub(Response.json({ detail: "Moderator only" }, { status: 403 }));
  expect((await get("..")).status).toBe(404);
  expect(fetchMock).not.toHaveBeenCalled();
  expect((await get("kiki")).status).toBe(403);
});
