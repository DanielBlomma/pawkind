import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { button, description, field, heading, messages, photo, photoUrl, renderIn, selectFile, stepText, textFile } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, step 1 needs a photo and shows its preview", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  expect(heading()).toContain(stepText(t, 1));
  fireEvent.click(button(t.continue));
  expect(screen.getByRole("alert").textContent).toContain(t.errors.photoRequired);
  expect(description(field(t.photoLabel))).toContain(t.errors.photoRequired);
  expect(field(t.photoLabel).getAttribute("aria-invalid")).toBe("true");
  await selectFile(t.photoLabel, photo);
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("img", { name: t.photoPreview }).getAttribute("src")).toBe(photoUrl);
  fireEvent.click(button(t.continue));
  expect(heading()).toContain(stepText(t, 2));
  expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
});

test("a file that is not a photo gives an error in step 1", async () => {
  const t = messages.en.NewCampaign;
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, textFile);
  expect(screen.getByRole("alert").textContent).toContain(t.errors.photoType);
  fireEvent.click(button(t.continue));
  expect(description(field(t.photoLabel))).toContain(t.errors.photoType);
  expect(heading()).toContain(stepText(t, 1));
});
