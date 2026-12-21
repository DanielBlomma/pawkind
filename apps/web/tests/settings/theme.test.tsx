import { fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { html, renderPage, resetSettings } from "./helpers";

afterEach(resetSettings);

test("the theme select and the high contrast checkbox show the same state", () => {
  renderPage();
  const select = screen.getByRole("combobox", { name: "Theme" }) as HTMLSelectElement;
  const checkbox = screen.getByRole("checkbox", { name: "High contrast" }) as HTMLInputElement;

  fireEvent.change(select, { target: { value: "high-contrast" } });
  expect(checkbox.checked).toBe(true);
  expect(html.dataset.theme).toBe("high-contrast");
  expect(localStorage.getItem("pawkind-theme")).toBe("high-contrast");

  fireEvent.click(checkbox);
  expect(select.value).toBe("default");
  expect(html.dataset.theme).toBeUndefined();
});

test("each checkbox has a visible label and a hint in ms", () => {
  renderPage("ms");
  expect(screen.getByRole("heading", { level: 1, name: "Tetapan kebolehcapaian" })).toBeDefined();
  expect(screen.getByRole("group", { name: "Paparan dan gerakan" })).toBeDefined();
  const checkbox = screen.getByRole("checkbox", { name: "Kurangkan gerakan" });
  expect(checkbox.getAttribute("aria-describedby")).toBe("setting-reducedMotion-hint");
  expect(document.getElementById("setting-reducedMotion-hint")?.textContent).toBe(
    "Tiada animasi dan tiada kandungan yang bergerak.",
  );
});
