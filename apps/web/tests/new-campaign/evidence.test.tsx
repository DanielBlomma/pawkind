import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillFacts, photoStep } from "./flow";
import { button, description, field, heading, messages, renderIn, selectFile, stepText, textFile } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

test.each(["en", "ms"] as const)("in %s, evidence that is not a photo or a PDF shows only its error, not the kept-file text", async (locale) => {
  const t = messages[locale].NewCampaign;
  renderIn(locale, <NewCampaignForm />);
  await photoStep(t);
  await fillFacts(t);
  await selectFile(t.evidenceLabel, textFile);
  expect(screen.queryByText(t.selectedFile.replace("{name}", "notes.txt"))).toBeNull();
  fireEvent.click(button(t.continue));
  expect(description(field(t.evidenceLabel))).toContain(t.errors.evidence.type);
  expect(description(field(t.evidenceLabel))).not.toContain("notes.txt");
  expect(heading()).toContain(stepText(t, 2));
});
