import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoTips } from "../../lib/photoTips";
import { button, heading, messages, photo, renderIn, selectFile, stepText } from "./helpers";
import { resetMocks } from "./mocks";
import { tips } from "./tips";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, each of the three or fewer tips has a text", (locale) => {
  expect(photoTips.length).toBeGreaterThan(0);
  expect(photoTips.length).toBeLessThanOrEqual(3);
  expect(Object.keys(messages[locale].PhotoTips.tips)).toEqual([...photoTips]);
});

test.each(["en", "ms"] as const)("in %s, step 1 shows the tips with the preview, and they have no control", async (locale) => {
  const t = messages[locale];
  renderIn(locale, <NewCampaignForm />);
  expect(tips(locale)).toBeNull();
  await selectFile(t.NewCampaign.photoLabel, photo);
  expect(screen.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeTruthy();
  const region = tips(locale)!;
  expect(within(region).getAllByRole("listitem").map((item) => item.textContent)).toEqual(Object.values(t.PhotoTips.tips));
  expect(region.querySelectorAll("button, a, input, select, textarea")).toHaveLength(0);
  expect(heading()).toContain(stepText(t.NewCampaign, 1));
  fireEvent.click(button(t.NewCampaign.continue));
  expect(heading()).toContain(stepText(t.NewCampaign, 2));
});
