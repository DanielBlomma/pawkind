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

// Two fast selects. The later file ends first, then the earlier photo, which must change nothing (B-179).
test.each([
  ["en", true],
  ["ms", true],
  ["en", false],
  ["ms", false],
] as const)("in %s, a slow earlier photo changes nothing after a later file (a photo: %s)", async (locale, good) => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  for (const name of ["first.jpg", "later.jpg"]) await selectFile(t.photoLabel, jpeg(name));
  await act(async () => (good ? reads[1].resolve(url("LATER")) : reads[1].reject(new Error("bad"))));
  await act(async () => reads[0].resolve(url("FIRST")));
  expect(screen.queryByRole("img")?.getAttribute("src")).toBe(good ? url("LATER") : undefined);
  expect(tips(locale) !== null).toBe(good);
  expect(announced()).toBe(good ? announcement(locale, "later.jpg") : "");
  expect(screen.queryByRole("alert")?.textContent?.includes(t.errors.photoType)).toBe(good ? undefined : true);
});
