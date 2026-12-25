import { test } from "../consoleErrors";
import { expectClear, expectSuggested, fillRest } from "../b144t/checks";
import { form, next, open, photo } from "../b144t/form";
import { answers, settle } from "../b144t/hold";
import { saveAndCheck } from "../b144t/save";
import { expectAnswers } from "./answer";
import { gateCase } from "./gateCase";

/** B-173 edge case: model files with no gate values give no suggestion, and the form still saves the Draft. */
test("B173 edge en: the gate case of the run decides the answer for a cat photo, and the form works", async ({ page }) => {
  const name = gateCase();
  test.skip(!name, "This test needs GATE_CASE and SPECIES_MANIFEST_PATH (a separate API run).");
  const f = form(page, "en");
  const bodies = answers(page);
  await open(f);
  await f.photoInput.setInputFiles(photo("cat.jpg"));
  const kind = name === "intact" ? "cat" : null;
  await expectAnswers(bodies, [kind]);
  await next(f, 2);
  await settle(page);
  if (kind) return expectSuggested(f, kind);
  await expectClear(f);
  await f.radio("cat").click();
  await fillRest(f, "Gate");
  await saveAndCheck(f, "Gate", "cat");
});
