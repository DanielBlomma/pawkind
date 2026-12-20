import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../../../docs/design/artifact");

/** The path of a file in docs/design/artifact; it makes the folder. */
export function out(file) {
  const path = resolve(root, file);
  mkdirSync(dirname(path), { recursive: true });
  return path;
}
