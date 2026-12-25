import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { expect } from "@playwright/test";

const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const sha256 = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** Checks that the API of this run got the manifest of GATE_CASE: intact, none (no "gate" key) or nothreshold. */
export function gateCase() {
  const { GATE_CASE: name, SPECIES_MANIFEST_PATH: path, SPECIES_MODEL_PATH: model, SPECIES_ONNX_PATH: onnx } = process.env;
  if (!name || !path) return null;
  const real = json(new URL("../../../../ml/models/species-manifest.json", import.meta.url).pathname);
  // The real weights and ONNX files, thus a null answer comes only from the gate.
  expect([sha256(model!), sha256(onnx!)]).toEqual([real.sha256, real.pretrained.sha256]);
  const { gate, ...rest } = json(path);
  const { gate: realGate, ...realRest } = real;
  expect(rest).toEqual(realRest);
  if (name === "intact") expect(gate).toEqual(realGate);
  if (name === "none") expect(gate).toBeUndefined();
  if (name === "nothreshold") {
    const file = join(dirname(path), gate.file);
    expect([sha256(file), "threshold" in json(file)]).toEqual([gate.sha256, false]);
  }
  expect(["intact", "none", "nothreshold"]).toContain(name);
  return name;
}
