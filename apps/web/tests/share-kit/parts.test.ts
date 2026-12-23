import { expect, test } from "vitest";

import type { SharePost } from "../../lib/shareKit";
import { postParts } from "../../lib/sharePostParts";

const link = "http://web.test/ms/campaigns/milo?src=tiktok";
const post = (text: string): SharePost => ({ network: "tiktok", locale: "ms", text, link });
const care = { text: "A cat needs a check.", locale: "en" } as const;

test("the parts are the text, the care need in its language and the link, and together they are the full text", () => {
  const text = `Bantu Milo: ${care.text}\nSasaran: RM 500\n${link}\n#PawKind`;
  const parts = postParts(post(text), care);
  expect(parts).toEqual([
    { kind: "text", text: "Bantu Milo: " },
    { kind: "care", text: care.text },
    { kind: "text", text: "\nSasaran: RM 500\n" },
    { kind: "link", text: link },
    { kind: "text", text: "\n#PawKind" },
  ]);
  expect(parts.map((part) => part.text).join("")).toBe(text);
});

test("the care need is the last one before the link, so a short care need does not mark an earlier word", () => {
  const short = { text: "a", locale: "en" } as const;
  const parts = postParts(post(`Help Milo, a cat.\nFor: a\n${link}`), short);
  expect(parts.map((part) => part.kind)).toEqual(["text", "care", "text", "link"]);
  expect(parts[0].text).toBe("Help Milo, a cat.\nFor: ");
});

test("a text without the care need or the link is plain text", () => {
  expect(postParts(post("Milo needs you."), care)).toEqual([{ kind: "text", text: "Milo needs you." }]);
});
