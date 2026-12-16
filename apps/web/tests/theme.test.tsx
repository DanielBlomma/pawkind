import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { ThemeSelect } from "../components/ThemeSelect";
import { themeScript, themeStorageKey } from "../lib/theme";
import en from "../messages/en.json";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

test("the theme select sets the theme on html and keeps it in localStorage", () => {
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <ThemeSelect />
    </NextIntlClientProvider>,
  );
  const select = screen.getByRole("combobox", { name: "Theme" }) as HTMLSelectElement;
  expect(select.value).toBe("default");

  fireEvent.change(select, { target: { value: "high-contrast" } });
  expect(document.documentElement.dataset.theme).toBe("high-contrast");
  expect(localStorage.getItem(themeStorageKey)).toBe("high-contrast");
  expect(select.value).toBe("high-contrast");

  fireEvent.change(select, { target: { value: "default" } });
  expect(document.documentElement.dataset.theme).toBeUndefined();
  expect(localStorage.getItem(themeStorageKey)).toBe("default");
});

test("the head script applies a saved theme and ignores an unknown value", () => {
  localStorage.setItem(themeStorageKey, "high-contrast");
  new Function(themeScript)();
  expect(document.documentElement.dataset.theme).toBe("high-contrast");

  delete document.documentElement.dataset.theme;
  localStorage.setItem(themeStorageKey, "x");
  new Function(themeScript)();
  expect(document.documentElement.dataset.theme).toBeUndefined();
});
