import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { button, description, field } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { renderForm, stored, texts } from "./form";

resetMocks(mocks);

// B-14: the text is required. The error summary (role alert) gets the focus, and the field says the error.
test.each([
  ["en", ""],
  ["ms", "   \n "],
] as const)("in %s, Preview with the text %j shows the error at the field and keeps the write step", (locale, text) => {
  const t = texts(locale);
  renderForm(locale);
  fireEvent.change(field(t.textLabel), { target: { value: text } });
  fireEvent.click(button(t.preview));
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toContain(t.textRequired);
  expect(document.activeElement?.contains(alert)).toBe(true);
  expect(field(t.textLabel).getAttribute("aria-invalid")).toBe("true");
  expect(description(field(t.textLabel))).toContain(t.textRequired);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(t.title);
  expect(stored()).toEqual([]);
});

test("the text field is a native textarea with a maximum of 1000 characters and the maximum in its hint", () => {
  const t = texts("en");
  renderForm("en");
  const text = field(t.textLabel);
  expect(text.tagName).toBe("TEXTAREA");
  expect(text.maxLength).toBe(1000);
  expect(description(text)).toContain("1,000");
  expect(field(t.photoLabel).type).toBe("file");
});
