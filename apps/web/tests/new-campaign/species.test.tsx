import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, a new campaign is only a cat or a dog (#2742)", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  const group = screen.getByRole("group", { name: t.speciesLegend });
  const radios = within(group).getAllByRole("radio") as HTMLInputElement[];
  expect(radios.map((radio) => radio.value)).toEqual(["cat", "dog"]);
});
