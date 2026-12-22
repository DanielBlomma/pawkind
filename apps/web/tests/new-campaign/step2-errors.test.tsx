import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { button, description, field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const locales = ["en", "ms"] as const;

test.each(locales)("in %s, each required field of step 2 gives its error, and the age does not", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  fireEvent.click(button(t.continue));
  const links = within(screen.getByRole("alert")).getAllByRole("link").map((link) => link.textContent);
  const e = t.errors;
  expect(links).toEqual([e.animalNameRequired, e.speciesRequired, e.careNeedRequired, e.target.required, e.evidence.required]);
  expect(description(field(t.animalNameLabel))).toContain(e.animalNameRequired);
  expect(description(screen.getByRole("group", { name: t.speciesLegend }))).toContain(e.speciesRequired);
  expect(description(field(t.careNeedLabel))).toContain(e.careNeedRequired);
  expect(description(field(t.targetLabel))).toContain(e.target.required);
  expect(description(field(t.evidenceLabel))).toContain(e.evidence.required);
  expect(field(t.ageLabel).getAttribute("aria-invalid")).toBeNull();
});
