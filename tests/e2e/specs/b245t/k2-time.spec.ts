import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { panelOf, stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { cases, openEditor, own, retype } from "./own";
import { readTrack, startTrack } from "./track";

/** K2: the time from the last key in the story to the first frame with the new suggestion in the window. */
for (const at of cases) {
  test(`K2 ${at.name}: the new suggestion is in the window in five seconds`, async ({ page }, info) => {
    const { locale } = at;
    const { field } = await openEditor(page, at);
    const { texts } = panelOf(page, locale);
    const [warm, standard] = stories(locale);
    await expect(texts).toHaveText([warm]);
    await field("story").evaluate((element) => element.scrollIntoView({ block: "start" }));
    await startTrack(field("story"));
    await retype(page, "story", own[locale].story);
    await expect(texts).toHaveText([warm, standard], { timeout: 10_000 });
    await expectSeen(texts.last());

    const { frames, keys } = await readTrack(page);
    const last = keys.at(-1)!;
    expect([last.id, last.value]).toEqual(["nc-story", own[locale].story]);
    const shown = frames.find(({ items, inWindow }) => inWindow && String(items) === String([warm, standard]))!;
    const time = shown.at - last.at;
    info.annotations.push({ type: "time", description: `${Math.round(time)} ms` });
    process.stdout.write(`${info.title}: ${Math.round(time)} ms\n`);
    expect(time).toBeGreaterThan(0);
    expect(time).toBeLessThan(5000);
    await page.screenshot({ path: info.outputPath(`k2-${at.size.width}-${locale}.png`) });
  });
}
