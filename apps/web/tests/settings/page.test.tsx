import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { settingNames, settings } from "../../lib/settings";
import { html, labels, renderPage, resetSettings, runScript, stubOs } from "./helpers";

afterEach(resetSettings);

test("each checkbox changes html at once and keeps the choice in localStorage", () => {
  renderPage();
  for (const name of settingNames) {
    const setting = settings[name];
    const checkbox = screen.getByRole("checkbox", { name: labels[name] }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(html.dataset[setting.attribute]).toBe(setting.on);
    expect(localStorage.getItem(setting.key)).toBe(setting.on);

    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(false);
    expect(html.dataset[setting.attribute]).toBeUndefined();
    expect(localStorage.getItem(setting.key)).toBe(setting.off);
  }
});

test("the saved choices come back after a reload", () => {
  renderPage();
  for (const name of settingNames) fireEvent.click(screen.getByRole("checkbox", { name: labels[name] }));
  cleanup();
  for (const name of settingNames) delete html.dataset[settings[name].attribute];

  // A reload: the head script runs first, then the page renders.
  stubOs();
  runScript();
  renderPage();
  for (const name of settingNames) {
    expect((screen.getByRole("checkbox", { name: labels[name] }) as HTMLInputElement).checked).toBe(true);
  }
});
