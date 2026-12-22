import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillFacts, photoStep } from "./flow";
import { button, field, heading, messages, photoUrl, renderIn, stepText } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, Back keeps the photo and all facts, also the evidence file", async (locale) => {
  const t = messages[locale].NewCampaign;
  const kept = (name: string) => screen.getByText(t.selectedFile.replace("{name}", name));
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  await fillFacts(t);
  fireEvent.click(button(t.back));
  expect(heading()).toContain(stepText(t, 1));
  expect(screen.getByRole("img", { name: t.photoPreview }).getAttribute("src")).toBe(photoUrl);
  expect(kept("bobby.jpg")).toBeTruthy();
  fireEvent.click(button(t.continue));
  expect(field(t.animalNameLabel).value).toBe("Bobby");
  expect(field(t.species.dog).checked).toBe(true);
  expect(field(t.targetLabel).value).toBe("1,500");
  expect(kept("estimate.pdf")).toBeTruthy();
  fireEvent.click(button(t.continue));
  expect(heading()).toContain(stepText(t, 3));
  fireEvent.click(button(t.back));
  expect(heading()).toContain(stepText(t, 2));
  expect(field(t.careNeedLabel).value).toBe("Surgery on a broken leg");
});
