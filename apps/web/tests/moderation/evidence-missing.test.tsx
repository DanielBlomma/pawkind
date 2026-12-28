import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import { renderIn } from "../helpers/renderIn";
import { files, links, texts } from "./evidenceItem";
import { kiki, queueOf } from "./translated";

afterEach(cleanup);

test.each(["en", "ms"] as const)("%s: a record without a stored file has its text and no link", (locale) => {
  renderIn(locale, <ReviewQueue initial={queueOf(files({ has_file: false }))} />);
  expect(links()).toEqual([]);
  expect(screen.getByText(/javascript:alert\(1\)/)).toBeTruthy();
  expect(screen.getByText(texts[locale].evidenceMissing)).toBeTruthy();
  expect(screen.queryByText(texts[locale].evidenceHint)).toBeNull();
});

test("a reported campaign has the link, but no text about the label. The name keeps its language", () => {
  renderIn("en", <ReviewQueue initial={queueOf({ ...kiki(null), name: { ms: "Bantu Kiki" }, status: "published" })} />);
  expect(screen.queryByText(texts.en.evidenceHint)).toBeNull();
  expect(within(links()[0]).getByText("Bantu Kiki").lang).toBe("ms");
});

test("the API gives the file of the first record, so a second record has only its text", () => {
  const [first] = files({}).evidence;
  renderIn("en", <ReviewQueue initial={queueOf({ ...files({}), evidence: [first, first] })} />);
  expect(links()).toHaveLength(1);
  expect(screen.getAllByText(/javascript:alert\(1\)/)).toHaveLength(2);
  cleanup();
  renderIn("en", <ReviewQueue initial={queueOf({ ...files({}), evidence: [{ ...first, has_file: false }, first] })} />);
  expect(links()).toEqual([]);
  expect(screen.getAllByText(texts.en.evidenceMissing)).toHaveLength(1);
  expect(screen.queryByText(texts.en.evidenceHint)).toBeNull();
});
