import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { newCampaignsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { fillFacts, photoStep } from "./flow";
import { button, field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, stubAnswer, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();

test.each(["en", "ms"] as const)("in %s, one click changes the suggested type, and Save keeps the choice of the shelter", async (locale) => {
  const t = messages[locale].NewCampaign;
  stubAnswer(async () => answer("cat"));
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  await screen.findByText(t.speciesSuggested);
  fireEvent.click(field(t.species.dog));
  expect(field(t.species.dog).checked).toBe(true);
  expect(screen.queryByText(t.speciesSuggested)).toBeNull();
  await fillFacts(t);
  fireEvent.click(button(t.continue));
  fireEvent.click(button(t.save));
  expect(parseNewCampaigns(sessionStorage.getItem(newCampaignsKey))[0].species).toBe("dog");
});
