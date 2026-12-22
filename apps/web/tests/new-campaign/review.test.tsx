import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { formatMoney } from "../../lib/money";
import { newCampaignsKey, parseNewCampaigns } from "../../lib/newCampaignStore";
import { fillToReview } from "./flow";
import { button, heading, messages, photoUrl, renderIn, stepText } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, step 3 shows the photo and all facts, and Save keeps one Draft", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  await fillToReview(t);
  expect(heading()).toContain(stepText(t, 3));
  expect(screen.getByRole("img", { name: t.photoAlt.replace("{animal}", "Bobby") }).getAttribute("src")).toBe(photoUrl);
  const values = Array.from(document.querySelectorAll("dd"), (dd) => dd.textContent);
  expect(values).toEqual(["Bobby", t.species.dog, t.notProvided, "Surgery on a broken leg", formatMoney(1500, locale), "estimate.pdf"]);
  fireEvent.click(button(t.save));
  expect(mocks.push).toHaveBeenCalledWith(`/${locale}/shelters/demo`);
  const stored = parseNewCampaigns(sessionStorage.getItem(newCampaignsKey));
  expect(stored).toHaveLength(1);
  expect(stored[0]).toMatchObject({ animalName: "Bobby", species: "dog", age: "", target: 1500, evidenceName: "estimate.pdf", photoSha256: "hash" });
  expect(JSON.stringify(stored)).not.toContain("%PDF");
});
