import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { change } from "./change";
import { expectFile } from "./file";
import { openDemo, sizes } from "./kit";
import { push } from "./push";
import { record, textsOf } from "./record";

const photo = "/demo/cat.svg";
const long = "Pembedahan mata dan selimut hangat untuk kucing tua Milo ".repeat(18).trim();

// B-143 (tester): a title of about 1,000 characters stays readable in the text area of the file, and ends with "…" after
// a full word. expectFile checks the place and the pixels of each line.
test("long: a title of 1,000 characters is readable and stays in the two files", async ({ page }) => {
  await record(page);
  await change(page, { name: { en: long, ms: long }, raised: 0, target: 1500 });
  const kit = await openDemo(page, "ms");
  for (const size of sizes) {
    const file = await push(page, kit, size, "ms");
    const lines = (await textsOf(page, file)).filter(({ font }) => font.includes("Outfit")).slice(1);
    const title = lines.map(({ text }) => text).join(" ");
    expect(title.length).toBeGreaterThan(60);
    expect(title.endsWith("…") && long.startsWith(`${title.slice(0, -1)} `), title).toBe(true);
    for (const { font } of lines) expect(Number(/(\d+)px/.exec(font)?.[1])).toBeGreaterThanOrEqual(40);
    await expectFile(page, file, size, { title, progress: "RM 0 terkumpul daripada RM 1,500 (0%)", photo, full: 0 });
  }
});

test("over: a campaign above its target shows more than 100 % and a full bar in the two files", async ({ page }) => {
  await record(page);
  await change(page, { raised: 12345.5, target: 500 });
  const kit = await openDemo(page, "en");
  const facts = { title: "Vaccines for Milo", progress: "RM 12,345.50 raised of RM 500 (2,469%)", photo, full: 1 };
  for (const size of sizes) await expectFile(page, await push(page, kit, size, "en"), size, facts);
});
