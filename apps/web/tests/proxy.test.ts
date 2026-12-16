import { expect, test } from "vitest";

import { routing } from "../i18n/routing";
import { config } from "../proxy";

test("the campaign matcher of the proxy has the same locales as the routing", () => {
  expect(config.matcher).toContain(`/(${routing.locales.join("|")})/campaigns/:path*`);
});
