import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { description, field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, liveRegion, stubAnswer, unstubAfterEach, type Species } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();

const cases = [["en", "cat"], ["en", "dog"], ["ms", "cat"], ["ms", "dog"]] as const;

test.each(cases)("in %s, a %s photo selects that type with the suggested line and one announcement", async (locale, species: Species) => {
  const t = messages[locale].NewCampaign;
  stubAnswer(async () => answer(species));
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  const line = await screen.findByText(t.speciesSuggested);
  expect(field(t.species[species]).checked).toBe(true);
  expect(field(t.species[species === "cat" ? "dog" : "cat"]).checked).toBe(false);
  expect(description(screen.getByRole("group", { name: t.speciesLegend }))).toBe(line.textContent);
  expect(liveRegion()).toBe(t.speciesSuggestedAnnounce.replace("{species}", t.species[species]));
});
