import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { button, field, messages, pdf, renderIn, selectFile, type } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, calls, settle, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;
const required = t.errors.speciesRequired;

async function continueWithout(fill: boolean) {
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  if (fill) {
    [[t.animalNameLabel, "Bobby"], [t.careNeedLabel, "Surgery"], [t.targetLabel, "500"]].forEach(([l, v]) => type(l, v));
    await selectFile(t.evidenceLabel, pdf);
  }
  button(t.continue).click();
  expect(screen.getAllByText(required).length).toBeGreaterThan(0);
  calls[0].resolve(answer("cat"));
  await settle();
  expect(screen.queryByText(required)).toBeNull();
  expect(field(t.species.cat).checked).toBe(true);
}

test("the suggestion removes the only error, and the focus goes from the closed summary to the radio", async () => {
  await continueWithout(true);
  expect(screen.queryByRole("link", { name: /./ })).toBeNull();
  expect(document.activeElement).toBe(field(t.species.cat));
});

test("with other errors, the summary stays and keeps the focus", async () => {
  await continueWithout(false);
  expect(document.activeElement).toBe(document.querySelector(".new-campaign-summary"));
});
