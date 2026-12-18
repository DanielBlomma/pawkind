import { readdirSync } from "node:fs";
import path from "node:path";

import { settings } from "../../../../apps/web/lib/settings";
import { settingModes } from "../pages";

/** The data of the B-42 tests: the demo drawings, and the widths, locales and modes of K2. */

export const demoDir = path.join(import.meta.dirname, "../../../../apps/web/public/demo");
export const drawings = readdirSync(demoDir)
  .filter((name) => name.endsWith(".svg"))
  .sort();

export const widths = [320, 390, 1280];
export const locales = ["en", "ms"] as const;
export const modes = [
  { name: "standard", storage: {} },
  { name: "high contrast", storage: { [settings.contrast.key]: settings.contrast.on } },
  { name: "large text", storage: { [settings.largeText.key]: settings.largeText.on } },
  settingModes[1],
] as const;
export const campaigns = { cat: "milo-vaccines", dog: "bella-leg-surgery", rabbit: "coco-food" } as const;
export const longTitle =
  "A very long demo campaign title for a shelter animal that needs food, medicine and a safe place to stay " +
  "Pneumonoultramicroscopicsilicovolcanoconiosis and much more care for many weeks after the surgery";
