import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { localDate } from "../../lib/receipts";
import { button } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { renderForm, stored, texts, toPreview } from "./form";

resetMocks(mocks);

test("Send to the moderator keeps one waiting update and opens the dashboard, also after a double click", async () => {
  const t = texts("en");
  renderForm("en");
  await toPreview("en", "Milo is well.");
  act(() => {
    button(t.send).click();
    button(t.send).click();
  });
  await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect(stored()).toHaveLength(1);
  expect(stored()[0]).toMatchObject({ campaignId: "milo-vaccines", text: "Milo is well.", date: localDate(new Date()), status: "waiting" });
  expect(stored()[0].photo).toBeUndefined();
  expect(mocks.push).toHaveBeenCalledTimes(1);
  expect(mocks.push).toHaveBeenCalledWith("/en/shelters/demo");
});

test("a failed save shows an alert, and a second click sends", async () => {
  const t = texts("en");
  renderForm("en");
  await toPreview("en", "Milo is well.");
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  fireEvent.click(button(t.send));
  expect((await screen.findByRole("alert")).textContent).toContain(t.publishError);
  expect(mocks.push).not.toHaveBeenCalled();
  fireEvent.click(button(t.send));
  setItem.mockRestore();
  await waitFor(() => expect(stored()).toHaveLength(1));
});
