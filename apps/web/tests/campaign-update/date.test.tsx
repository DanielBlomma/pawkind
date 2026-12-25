import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, waitFor } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { button } from "../new-campaign/helpers";
import { resetMocks } from "../new-campaign/mocks";
import { renderForm, stored, texts, toPreview } from "./form";

resetMocks(mocks);
afterEach(() => vi.useRealTimers());

test("the stored date is the local date of the send, not of the preview", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 17, 23, 59));
  renderForm("en");
  await toPreview("en", "Milo is well.");
  vi.setSystemTime(new Date(2026, 11, 18, 0, 1));
  fireEvent.click(button(texts("en").send));
  await waitFor(() => expect(stored()[0].date).toBe("2026-12-18"));
});
