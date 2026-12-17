import { NextRequest } from "next/server";
import { expect, test } from "vitest";

import { routing } from "../i18n/routing";
import { campaignNotFoundHeader } from "../lib/not-found";
import proxy, { config } from "../proxy";

test("the campaign matcher of the proxy has the same locales as the routing", () => {
  expect(config.matcher).toContain(
    `/(${routing.locales.join("|")})/campaigns/:path*`,
  );
});

// The proxy passes its request headers on with the x-middleware-request- prefix (NextResponse.next and rewrite).
function campaignMarker(
  path: string,
  init?: { headers: Record<string, string> },
) {
  const response = proxy(
    new NextRequest(new URL(path, "http://localhost"), init),
  );
  return response.headers.get(`x-middleware-request-${campaignNotFoundHeader}`);
}

test.each([
  "/en/campaigns/unknown",
  "/ms/campaigns/unknown/donate",
  "/en/campaigns/milo-vaccines.",
  // B-47: a bad percent encoding. Without the marker, the server gave HTTP 500.
  "/en/campaigns/%ZZ",
  "/ms/campaigns/%E0%A4%A/donate",
])("the proxy marks %s as an unknown campaign", (path) => {
  expect(campaignMarker(path)).toBe("1");
});

test.each([
  "/en/campaigns/milo-vaccines",
  "/ms/campaigns/milo-vaccines/donate",
  "/en/xx",
  "/en",
])(
  "the proxy does not mark %s, also when the browser sends the header",
  (path) => {
    expect(
      campaignMarker(path, { headers: { [campaignNotFoundHeader]: "1" } }),
    ).toBeNull();
  },
);
