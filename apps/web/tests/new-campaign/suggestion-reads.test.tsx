import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { act } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { messages, renderIn, selectFile } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg, reads, slowRead } from "./slowRead";
import { calls, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;

test("the form sends only the last photo, also when the read of an earlier photo ends later", async () => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, jpeg("first.jpg"));
  await selectFile(t.photoLabel, jpeg("second.jpg"));
  await act(async () => reads[1].resolve("data:image/jpeg;base64,AAAA"));
  await act(async () => reads[0].resolve("data:image/jpeg;base64,AAAA"));
  expect(calls).toHaveLength(1);
});
