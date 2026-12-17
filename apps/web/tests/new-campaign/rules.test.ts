import { expect, test } from "vitest";

import { checkFacts, targetLimits, type FactsInput } from "../../lib/newCampaign";
import { pdf, photo, textFile } from "./helpers";

const valid: FactsInput = { animalName: "Bobby", species: "dog", age: "", careNeed: "Surgery", target: "500", evidence: pdf };

test("the funding target is RM 50 to RM 50,000", () => {
  expect(targetLimits).toEqual({ min: 50, max: 50_000 });
  expect(checkFacts({ ...valid, target: "49.99" }).target).toBe("min");
  expect(checkFacts({ ...valid, target: "50" }).target).toBeUndefined();
  expect(checkFacts({ ...valid, target: "50000" }).target).toBeUndefined();
  expect(checkFacts({ ...valid, target: "50,000" }).target).toBeUndefined();
  expect(checkFacts({ ...valid, target: "50000.01" }).target).toBe("max");
});

test("all facts except the age are required, and the evidence is one photo or PDF", () => {
  expect(checkFacts(valid)).toEqual({});
  expect(checkFacts({ animalName: " ", species: "", age: "", careNeed: "", target: "", evidence: null })).toEqual({
    animalName: "required",
    species: "required",
    careNeed: "required",
    target: "required",
    evidence: "required",
  });
  expect(checkFacts({ ...valid, evidence: photo })).toEqual({});
  expect(checkFacts({ ...valid, evidence: textFile }).evidence).toBe("type");
});
