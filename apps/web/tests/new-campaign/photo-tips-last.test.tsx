import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { messages, renderIn, selectFile } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg, reads, slowRead } from "./slowRead";
import { announced, announcement, tips } from "./tips";

resetMocks(mocks);

const url = (text: string) => `data:image/jpeg;base64,${text}`;
const src = () => screen.queryByRole("img")?.getAttribute("src");

/** Two fast selects. The later file ends first, then the earlier photo (B-179). */
async function selectTwo(locale: "en" | "ms", endLater: () => void) {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
  renderIn(locale, <NewCampaignForm />);
  for (const name of ["first.jpg", "later.jpg"]) await selectFile(messages[locale].NewCampaign.photoLabel, jpeg(name));
  await act(async () => endLater());
  await act(async () => reads[0].resolve(url("FIRST")));
}

test.each(["en", "ms"] as const)("in %s, a slow earlier photo does not replace the later photo", async (locale) => {
  await selectTwo(locale, () => reads[1].resolve(url("LATER")));
  expect(src()).toBe(url("LATER"));
  expect(tips(locale)).not.toBeNull();
  expect(announced()).toBe(announcement(locale, "later.jpg"));
});

test.each(["en", "ms"] as const)("in %s, a slow earlier photo does not replace the note of a later file that fails", async (locale) => {
  await selectTwo(locale, () => reads[1].reject(new Error("bad")));
  expect(screen.getByRole("alert").textContent).toContain(messages[locale].NewCampaign.errors.photoType);
  expect([src(), tips(locale), announced()]).toEqual([undefined, null, ""]);
});
