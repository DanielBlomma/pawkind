import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { localDate } from "../../lib/receipts";
import { button } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { renderForm, stored, texts, toPreview } from "./form";

resetMocks(mocks);

test("Approve and publish saves one update and opens the campaign page, also after a double click", async () => {
  const t = texts("en");
  renderForm("en");
  await toPreview("en", "Milo is well.");
  act(() => {
    button(t.publish).click();
    button(t.publish).click();
  });
  expect(stored()).toHaveLength(1);
  expect(stored()[0]).toMatchObject({ campaignId: "milo-vaccines", text: "Milo is well.", date: localDate(new Date()) });
  expect(stored()[0].photo).toBeUndefined();
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(mocks.push).toHaveBeenCalledWith("/en/campaigns/milo-vaccines#updates");
});

test("a failed save shows an alert, and a second click publishes", async () => {
  const t = texts("en");
  renderForm("en");
  await toPreview("en", "Milo is well.");
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  fireEvent.click(button(t.publish));
  expect(screen.getByRole("alert").textContent).toContain(t.publishError);
  expect(mocks.push).not.toHaveBeenCalled();
  fireEvent.click(button(t.publish));
  setItem.mockRestore();
  expect(stored()).toHaveLength(1);
});
