import { cleanup, fireEvent } from "@testing-library/react";
import type { SetStateAction } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { EvidenceField } from "../../components/newCampaign/EvidenceField";
import { FactField } from "../../components/newCampaign/FactField";
import { emptyFacts, type FactsInput } from "../../lib/newCampaign";
import { field, messages, pdf, renderIn, selectFile } from "./helpers";

afterEach(cleanup);
const t = messages.en.NewCampaign;
/** The facts after the suggestion: React has not rendered them in the field yet. */
const latest: FactsInput = { ...emptyFacts, species: "cat" };

/** The facts that the field makes from the latest facts. */
function next(setFacts: ReturnType<typeof vi.fn>) {
  const update = setFacts.mock.calls[0][0] as SetStateAction<FactsInput>;
  return typeof update === "function" ? update(latest) : update;
}

test("a text field changes only its own fact in the latest facts, so a suggestion at the same time stays", () => {
  const setFacts = vi.fn();
  renderIn("en", <FactField name="animalName" facts={emptyFacts} setFacts={setFacts} errors={{}} />);
  fireEvent.change(field(t.animalNameLabel), { target: { value: "Bobby" } });
  expect(next(setFacts)).toEqual({ ...latest, animalName: "Bobby" });
});

test("the evidence field changes only the evidence in the latest facts", async () => {
  const setFacts = vi.fn();
  renderIn("en", <EvidenceField facts={emptyFacts} setFacts={setFacts} errors={{}} />);
  await selectFile(t.evidenceLabel, pdf);
  expect(next(setFacts)).toEqual({ ...latest, evidence: pdf });
});
