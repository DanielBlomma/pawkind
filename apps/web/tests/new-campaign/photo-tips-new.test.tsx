import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { messages, renderIn, selectFile } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg, reads, slowRead } from "./slowRead";
import { tips } from "./tips";

resetMocks(mocks);
beforeEach(() => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
});

test.each(["en", "ms"] as const)("in %s, one live region says busy and then the tips, again for each new photo", async (locale) => {
  const t = messages[locale];
  const preview = () => screen.queryByRole("img", { name: t.NewCampaign.photoPreview });
  renderIn(locale, <NewCampaignForm />);
  const live = document.querySelector("form [aria-live='polite']")!;
  expect(live.textContent).toBe("");
  for (const [index, name] of ["first.jpg", "second.jpg"].entries()) {
    await selectFile(t.NewCampaign.photoLabel, jpeg(name));
    expect([live.textContent, preview(), tips(locale)]).toEqual([t.PhotoTips.busy, null, null]);
    await act(async () => reads[index].resolve(`data:image/jpeg;base64,${index}`));
    expect(live.contains(tips(locale))).toBe(true);
    expect(live.textContent).not.toContain(t.PhotoTips.busy);
    expect(preview()?.getAttribute("src")).toBe(`data:image/jpeg;base64,${index}`);
  }
});
