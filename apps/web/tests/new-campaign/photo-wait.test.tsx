import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { button, field, heading, messages, renderIn, selectFile, stepText } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg as file, reads, slowRead } from "./slowRead";

resetMocks(mocks);
const t = messages.en.NewCampaign;
beforeEach(() => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
});

test("Continue waits for the read of a new photo, and a failed read stays on step 1 with an error", async () => {
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, file("first.jpg"));
  await act(async () => reads[0].resolve("data:image/jpeg;base64,FIRST"));
  await selectFile(t.photoLabel, file("broken.jpg"));
  expect(button(t.continue).disabled).toBe(true);
  fireEvent.submit(button(t.continue).closest("form")!);
  expect(heading()).toContain(stepText(t, 1));
  await act(async () => reads[1].reject(new Error("bad")));
  expect(screen.queryByRole("img", { name: t.photoPreview })).toBeNull();
  fireEvent.click(button(t.continue));
  expect(heading()).toContain(stepText(t, 1));
  expect(field(t.photoLabel).getAttribute("aria-invalid")).toBe("true");
});
