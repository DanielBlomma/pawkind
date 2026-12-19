import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

const folder = join(__dirname, "../public/demo");
const drawings = readdirSync(folder).filter((name) => name.endsWith(".svg"));

test.each(drawings)("%s loads no font, script or image from another file or server", (name) => {
  const text = readFileSync(join(folder, name), "utf8");
  // The SVG namespace is a name, not a request. Each other address can load a resource.
  const addresses = text.match(/[a-z]+:\/\/[^"'\s)]*/gi) ?? [];
  expect(addresses).toEqual(["http://www.w3.org/2000/svg"]);
  expect(text).not.toMatch(/href|url\(|@import|@font-face|<script|<image|<foreignObject|<style/i);
});
