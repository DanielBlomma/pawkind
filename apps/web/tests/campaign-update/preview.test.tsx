import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { formatDate } from "../../lib/date";
import { localDate } from "../../lib/receipts";
import { button, field, messages, photo, photoUrl } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { renderForm, stored, texts, toPreview } from "./form";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, the preview shows the update, saves nothing, and Change keeps the text", async (locale) => {
  const t = texts(locale);
  renderForm(locale);
  const heading = await toPreview(locale, "  Milo is well.\nThank you.  ", photo);
  expect(heading.textContent).toBe(t.previewTitle);
  expect(document.activeElement).toBe(heading);
  const item = screen.getByRole("listitem");
  expect(item.querySelector("time")?.textContent).toBe(formatDate(localDate(new Date()), locale));
  expect(item.querySelector("p")?.textContent).toBe("Milo is well.\nThank you.");
  expect(screen.getByRole("img", { name: messages[locale].Campaign.updatePhotoAlt }).getAttribute("src")).toBe(photoUrl);
  expect(stored()).toEqual([]);
  fireEvent.click(button(t.change));
  expect(field(t.textLabel).value).toBe("  Milo is well.\nThank you.  ");
  expect(stored()).toEqual([]);
});
