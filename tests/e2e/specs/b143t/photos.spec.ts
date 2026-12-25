import { test } from "../consoleErrors";
import { photoUrl } from "./change";
import { factsOf } from "./facts";
import { expectFile } from "./file";
import { milo, openDemo, sizes } from "./kit";
import { push } from "./push";
import { record } from "./record";
import { testPhoto, type Kind } from "./testPhoto";

const kinds: Kind[] = [
  { type: "image/jpeg", width: 1600, height: 400 },
  { type: "image/png", width: 300, height: 1500 },
  { type: "image/webp", width: 1600, height: 900 },
  { type: "image/webp", width: 60, height: 90 },
  { type: "image/png", width: 900, height: 700, clear: true },
];

// B-143 (tester): each kind of photo fills the photo area of the downloaded file with one scale, from its middle. A
// transparent part is cream (expectFile paints the same picture and compares the pixels).
for (const kind of kinds) {
  test(`photo ${kind.type} ${kind.width}x${kind.height}${kind.clear ? " transparent" : ""}: no stretch in the two files`, async ({ page }) => {
    await record(page);
    await page.goto("/en/help");
    const { mimeType: contentType, buffer: body } = await testPhoto(page, kind);
    await page.route(photoUrl, (route) => route.fulfill({ contentType, body }));
    const kit = await openDemo(page, "en");
    const facts = await factsOf(page, milo, "en");
    for (const size of sizes) await expectFile(page, await push(page, kit, size, "en"), size, facts);
  });
}
