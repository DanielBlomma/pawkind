import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { openKit, postParts, posts } from "./kit";

// K2: the e2e worker has no model key, so each post is the standard template with the approved facts only.
test("the posts are the standard template texts, each with its campaign link", async ({ page }) => {
  await openKit(page, "en");
  const [facebook, , , , , tiktok] = await postParts(posts(page));
  const link = (locale: string, network: string) => `http://[^/]+/${locale}/campaigns/milo-vaccines\\?src=${network}`;
  const standard = `^Help Milo, .+\\.\\nThe money pays for: .+\\nOur target is RM [\\d,.]+\\.\\nDonate here: ${link("en", "facebook")}$`;
  expect(facebook.text).toMatch(new RegExp(standard));
  expect(tiktok.text).toMatch(new RegExp(`^Bantu Milo: .+\\nSasaran: RM [\\d,.]+\\n${link("ms", "tiktok")}\\n#PawKind$`));
});
