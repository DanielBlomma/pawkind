import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { button, description, field, heading, messages, renderIn, selectFile, stepText, textFile } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);

test("a file that is not a photo gives an error in step 1", async () => {
  const t = messages.en.NewCampaign;
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, textFile);
  expect(screen.getByRole("alert").textContent).toContain(t.errors.photoType);
  fireEvent.click(button(t.continue));
  expect(description(field(t.photoLabel))).toContain(t.errors.photoType);
  expect(heading()).toContain(stepText(t, 1));
});
