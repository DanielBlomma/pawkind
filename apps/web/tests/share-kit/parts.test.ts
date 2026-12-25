import { expect, test } from "vitest";

import { isPostParts } from "../../lib/sharePostParts";

const parts = [
  { kind: "text", text: "Bantu Milo: " },
  { kind: "care_need", text: "RM 500" },
  { kind: "text", text: "\nSasaran: RM 500\n" },
  { kind: "link", text: "http://web.test/ms/campaigns/milo?src=tiktok" },
];
const text = parts.map((part) => part.text).join("");

test("parts that together are the text are valid, also with a care need that is the same as the target", () => {
  expect(isPostParts(parts, text)).toBe(true);
});

test.each([
  ["parts that are not the text", parts, `${text}!`],
  ["an unknown kind", [...parts.slice(0, 3), { kind: "script", text: parts[3].text }], text],
  ["a part that is not text", [...parts.slice(0, 3), { kind: "link", text: 5 }], text],
  ["no parts", null, text],
])("%s are not valid", (_, value, whole) => {
  expect(isPostParts(value, whole)).toBe(false);
});
