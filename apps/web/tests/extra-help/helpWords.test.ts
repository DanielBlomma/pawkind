import { expect, test } from "vitest";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

const messages = { en, ms };

// B-71: the label help keeps its meaning: a computer model, only visibility, it can be wrong, it hides nothing.
test.each([
  ["en", /computer model predicts which cats and dogs/, /only gives these animals extra visibility/, /model can be wrong/, /never hides a campaign or moves it down/],
  ["ms", /Model komputer meramalkan kucing dan anjing/, /hanya memberi haiwan ini lebih perhatian/, /boleh tersilap/, /tidak pernah menyembunyikan kempen atau menurunkannya/],
] as const)("in %s, the help keeps the B-71 meaning of Needs extra help", (locale, model, visibility, wrong, order) => {
  const help = messages[locale].Help;
  for (const part of [model, visibility, wrong]) expect(help.labelTexts.needsExtraHelp).toMatch(part);
  expect(help.labelsIntro).toMatch(order);
});
