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
import { announced, announcement, tips } from "./tips";

resetMocks(mocks);
beforeEach(() => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
});

test.each(["en", "ms"] as const)("in %s, step 1 shows busy and then the tips, and announces the tips again for each new photo", async (locale) => {
  const t = messages[locale];
  const preview = () => screen.queryByRole("img", { name: t.NewCampaign.photoPreview });
  renderIn(locale, <NewCampaignForm />);
  const live = document.querySelector("form [aria-live='polite']");
  expect(announced()).toBe("");
  for (const [index, name] of ["first.jpg", "second.jpg"].entries()) {
    await selectFile(t.NewCampaign.photoLabel, jpeg(name));
    expect(screen.getByText(t.PhotoTips.busy)).toBeTruthy();
    expect([announced(), preview(), tips(locale)]).toEqual(["", null, null]);
    await act(async () => reads[index].resolve(`data:image/jpeg;base64,${index}`));
    expect(tips(locale)).not.toBeNull();
    expect(screen.queryByText(t.PhotoTips.busy)).toBeNull();
    expect(announced()).toBe(announcement(locale, name));
    expect(document.querySelector("form [aria-live='polite']")).toBe(live);
    expect(preview()?.getAttribute("src")).toBe(`data:image/jpeg;base64,${index}`);
  }
});
