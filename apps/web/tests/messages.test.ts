import { expect, test } from "vitest";

import en from "../messages/en.json";
import ms from "../messages/ms.json";

type Messages = { [key: string]: string | Messages };

/** All keys of a message file as dot paths, for example "Browse.title". */
function keysOf(messages: Messages, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "string" ? [`${prefix}${key}`] : keysOf(value, `${prefix}${key}.`),
  );
}

function missingKeys(source: Messages, target: Messages): string[] {
  const targetKeys = new Set(keysOf(target));
  return keysOf(source).filter((key) => !targetKeys.has(key));
}

test("each message key in en is also in ms", () => {
  expect(missingKeys(en, ms)).toEqual([]);
});

test("each message key in ms is also in en", () => {
  expect(missingKeys(ms, en)).toEqual([]);
});

test("the check finds a key that is in en but not in ms", () => {
  const browseWithoutTitle = Object.fromEntries(Object.entries(ms.Browse).filter(([key]) => key !== "title"));
  expect(missingKeys(en, { ...ms, Browse: browseWithoutTitle })).toEqual(["Browse.title"]);
});
