// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

// B-78: each page uses the fonts of Daniel's artifact (#2748), so no file of the web app names the old font.
const web = join(__dirname, "..");
const roots = [web, join(web, "../../packages/design-system")];
const skipped = /(^|\/)(node_modules|\.next)(\/|$)|\.(woff2?|png|jpe?g|ico|tsbuildinfo)$/;

const files = roots.flatMap((root) =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((file) => !skipped.test(file.slice(root.length))),
);

test("the check reads the files of the app and of the design system", () => {
  expect(files).toContain(join(web, "app/fonts/fonts.css"));
  expect(files).toContain(join(roots[1], "src/scales.ts"));
});

test.each(files)("%s does not name the old font", (file) => {
  expect(readFileSync(file, "utf8")).not.toMatch(/plus[\s_-]*jakarta/i);
});
