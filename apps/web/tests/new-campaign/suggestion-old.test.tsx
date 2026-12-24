import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { act, fireEvent, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { button, field, messages, renderIn, selectFile } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg, reads, slowRead } from "./slowRead";
import { answer, calls, liveRegion, settle, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;

test("an answer for the earlier photo during the read of a new photo does not count", async () => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, jpeg("first.jpg"));
  await act(async () => reads[0].resolve("data:image/jpeg;base64,AAAA"));
  await selectFile(t.photoLabel, jpeg("second.jpg"));
  calls[0].resolve(answer("cat"));
  await settle();
  expect(liveRegion()).toBe("");
  await act(async () => reads[1].resolve("data:image/jpeg;base64,AAAA"));
  fireEvent.click(button(t.continue));
  expect(field(t.species.cat).checked).toBe(false);
  calls[1].resolve(answer("dog"));
  await screen.findByText(t.speciesSuggested);
  expect(field(t.species.dog).checked).toBe(true);
});
