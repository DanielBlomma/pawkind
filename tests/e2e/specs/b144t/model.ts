import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

import { expect } from "@playwright/test";

const sha256 = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");

/**
 * True when the run gives the API the real model (SPECIES_MODEL_PATH and SPECIES_ONNX_PATH). False only when both are
 * unset (CI has no model, so these tests skip there). When one is set, both files must exist with the SHA-256 of
 * ml/models/species-manifest.json, else the test fails.
 */
export function realModel() {
  const { SPECIES_MODEL_PATH: model, SPECIES_ONNX_PATH: onnx, SPECIES_MANIFEST_PATH: other } = process.env;
  if (!model && !onnx) return false;
  const manifest = JSON.parse(readFileSync(new URL("../../../../ml/models/species-manifest.json", import.meta.url), "utf8"));
  expect(other ?? "default manifest").toBe("default manifest");
  expect([model && existsSync(model), onnx && existsSync(onnx)]).toEqual([true, true]);
  expect([sha256(model!), sha256(onnx!)]).toEqual([manifest.sha256, manifest.pretrained.sha256]);
  return true;
}

/** True when the run gives the API a manifest path with no file: the API starts without a model. */
export function noModel() {
  const manifest = process.env.SPECIES_MANIFEST_PATH;
  const { SPECIES_MODEL_PATH: model, SPECIES_ONNX_PATH: onnx } = process.env;
  return Boolean(manifest) && !existsSync(manifest!) && !model && !onnx;
}
