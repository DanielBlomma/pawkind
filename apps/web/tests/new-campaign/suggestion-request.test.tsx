import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";
import { calls, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();

test("the form sends only the small JPEG copy, as the multipart field file", async () => {
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(messages.en.NewCampaign);
  expect(calls).toHaveLength(1);
  expect(calls[0].url).toBe("/api/species/suggestion");
  expect(calls[0].init.method).toBe("POST");
  // One field only, the JPEG Blob: the request has no demo text (#3112).
  const body = calls[0].init.body as FormData;
  expect([...body.keys()]).toEqual(["file"]);
  const file = body.get("file") as File;
  expect(file).toBeInstanceOf(Blob);
  expect(file.type).toBe("image/jpeg");
  // The mocked copy is "data:image/jpeg;base64,AAAA": three zero bytes.
  expect(Array.from(new Uint8Array(await file.arrayBuffer()))).toEqual([0, 0, 0]);
});
