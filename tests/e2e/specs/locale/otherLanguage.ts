import { expect } from "@playwright/test";

import { messages, normal, texts, type Result } from "./texts";

/** Checks that no text of the other language shows. */
export function expectNoOtherLanguage(result: Result) {
  // No text of the other language shows, except the texts that are the same in both (for example "Demo").
  const ms = Object.fromEntries(texts(messages.ms));
  const enOnly = texts(messages.en).filter(([key, value]) => ms[key] !== value && !value.includes("{"));
  expect(enOnly.length).toBeGreaterThan(20);
  for (const [key, value] of enOnly) {
    expect(result.ms.text, key).not.toContain(normal(value));
  }
  const en = Object.fromEntries(texts(messages.en));
  for (const [key, value] of texts(messages.ms)) {
    if (en[key] === value || value.includes("{")) continue;
    expect(result.en.text, key).not.toContain(normal(value));
  }
}
