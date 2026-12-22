import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { formatMoney } from "../../lib/money";
import { photoStep } from "./flow";
import { button, description, field, messages, renderIn, type } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const locales = ["en", "ms"] as const;

test.each(locales)("in %s, the target hint and the errors give RM 50 and RM 50,000", async (locale) => {
  const t = messages[locale].NewCampaign;
  const limits = (text: string) => text.replace("{min}", formatMoney(50, locale)).replace("{max}", formatMoney(50_000, locale));
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  expect(description(field(t.targetLabel))).toContain(limits(t.targetHint));
  type(t.targetLabel, "49.99");
  fireEvent.click(button(t.continue));
  expect(description(field(t.targetLabel))).toContain(limits(t.errors.target.min));
  type(t.targetLabel, "50000.01");
  fireEvent.click(button(t.continue));
  expect(description(field(t.targetLabel))).toContain(limits(t.errors.target.max));
});
