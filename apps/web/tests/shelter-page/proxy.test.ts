import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";

import { shelterNotFoundHeader } from "../../lib/not-found";
import proxy from "../../proxy";
import { stubFetch } from "../campaign-api/fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

async function marker(path: string, headers?: Record<string, string>) {
  const response = await proxy(new NextRequest(new URL(path, "http://localhost"), { headers }));
  return response.headers.get(`x-middleware-request-${shelterNotFoundHeader}`);
}

test("a shelter page path asks the public API, and a 404 marks the shelter as not found", async () => {
  const fetchMock = stubFetch(404);
  expect(await marker("/ms/shelter/waiting-shelter")).toBe("1");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/shelter-pages/waiting-shelter");
});

test("an approved shelter and an API failure get no mark, so the page shows itself or its error", async () => {
  stubFetch(200, { id: "paws-haven-kl" });
  expect(await marker("/en/shelter/paws-haven-kl")).toBeNull();
  stubFetch(500);
  expect(await marker("/en/shelter/paws-haven-kl")).toBeNull();
});

test("a mark from the browser does not count, and other paths do not ask the API", async () => {
  const fetchMock = stubFetch(404);
  expect(await marker("/en/shelters/demo", { [shelterNotFoundHeader]: "1" })).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await marker("/en/shelter/%E0%A4%A")).toBe("1");
});
