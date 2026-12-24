import { expect } from "@playwright/test";

import { holdJobs, release } from "../../b28t/hold";
import { standard } from "../expected";
import { kitOf, linkTo, postsOf, texts } from "../kit";
import { readPosts } from "../read";
import { shot } from "../shots";
import { warm } from "../warm";
import { test } from "./fixture";
import { type Mode, runStub, shareJob } from "./job";
import { luna } from "./member";
import { published } from "./publish";

const record: Record<Mode, unknown[]> = {
  "new-fact": [["template", "rejected", "standard"]],
  "extra-field": [["template", "rejected", "standard"]],
  error: [["template", "failed", "standard"]],
  valid: [["model", null, "warm"]],
};

// B-139 K2 (tester): the real worker runs the job with a model stub. A reply with a new fact, an extra field or an error
// is rejected: the kit shows the 6 standard texts with only the approved facts. The control "valid" shows "warm".
for (const mode of Object.keys(record) as Mode[]) {
  test(`k2 ${mode}: the kit shows the ${mode === "valid" ? "warm" : "standard"} texts`, async ({ page, shelter, baseURL, moderator }) => {
    test.setTimeout(150e3);
    const id = await published(page, moderator);
    const kind = holdJobs(shelter.email);
    const kit = kitOf(page, `own-campaign-${id}`);
    try {
      await page.goto("/en/shelters");
      await kit.locator("summary").click();
      await expect(kit.locator(".share-kit-state")).toHaveText(texts.en.ShareKit.wait);
      runStub(kind, mode);
      await expect(postsOf(kit)).toHaveCount(6, { timeout: 25e3 });
    } finally {
      release(kind);
    }
    const want = (mode === "valid" ? warm : standard)(luna, linkTo(baseURL, id));
    expect((await readPosts(kit)).map((post) => post.text)).toEqual([...want.ms, ...want.en]);
    await expect(kit).not.toContainText(/9 years|prize|tahun/);
    expect(shareJob(id)).toEqual([["succeeded", "b139t-stub", record[mode]]]);
    if (mode === "new-fact") await shot(page, "k2", kit);
  });
}
