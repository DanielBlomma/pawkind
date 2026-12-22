import { afterEach, expect, test, vi } from "vitest";

import { attributes, resetSettings, runScript, stubOs } from "./helpers";

afterEach(resetSettings);

test("without a saved choice, all settings are off on a device with no preferences", () => {
  stubOs();
  runScript();
  expect(attributes()).toEqual({ contrast: undefined, largeText: undefined, simplified: undefined, reducedMotion: undefined });
});

test("without a saved choice, the OS contrast and motion preferences are the default", () => {
  stubOs("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
  runScript();
  expect(attributes()).toEqual({
    contrast: "high-contrast",
    largeText: undefined,
    simplified: undefined,
    reducedMotion: "reduce",
  });
});

test("a saved choice wins over the OS preference, and an unknown value follows the OS", () => {
  stubOs("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
  localStorage.setItem("pawkind-theme", "default");
  localStorage.setItem("pawkind-motion", "x");
  localStorage.setItem("pawkind-text-size", "large");
  localStorage.setItem("pawkind-view", "simple");
  runScript();
  expect(attributes()).toEqual({ contrast: undefined, largeText: "large", simplified: "simple", reducedMotion: "reduce" });
});

test("the OS preferences apply when the browser blocks localStorage", () => {
  stubOs("(prefers-contrast: more)", "(prefers-reduced-motion: reduce)");
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  runScript();
  expect(attributes()).toMatchObject({ contrast: "high-contrast", reducedMotion: "reduce" });
});
