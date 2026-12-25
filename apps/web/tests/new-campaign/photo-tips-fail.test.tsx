import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { button, heading, messages, photoUrl, renderIn, selectFile, stepText } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg, reads, slowRead } from "./slowRead";
import { tips } from "./tips";

resetMocks(mocks);
beforeEach(() => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
});

test.each(["en", "ms"] as const)("in %s, a photo that the browser cannot read gives the error and no tips, and a new photo works", async (locale) => {
  const t = messages[locale];
  renderIn(locale, <NewCampaignForm />);
  await selectFile(t.NewCampaign.photoLabel, jpeg("first.jpg"));
  await act(async () => reads[0].resolve(photoUrl));
  await selectFile(t.NewCampaign.photoLabel, jpeg("broken.jpg"));
  await act(async () => reads[1].reject(new Error("bad")));
  expect(document.querySelector("form [aria-live='polite']")!.textContent).toBe("");
  expect([screen.queryByRole("img"), tips(locale)]).toEqual([null, null]);
  expect(screen.getByRole("alert").textContent).toContain(t.NewCampaign.errors.photoType);
  await selectFile(t.NewCampaign.photoLabel, jpeg("good.jpg"));
  await act(async () => reads[2].resolve(photoUrl));
  expect(tips(locale)).not.toBeNull();
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(button(t.NewCampaign.continue));
  expect(heading()).toContain(stepText(t.NewCampaign, 2));
});
