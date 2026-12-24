import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));
import { act, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { photoStep } from "./flow";
import { field, messages, renderIn } from "./helpers";
import { resetMocks } from "./mocks";
import { answer, calls, liveRegion, stubFetch, unstubAfterEach } from "./suggestion";

resetMocks(mocks);
unstubAfterEach();
const t = messages.en.NewCampaign;
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test("with no answer after 5 seconds, the form stops the request, and a later answer selects nothing", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  stubFetch();
  renderIn("en", <NewCampaignForm />);
  await photoStep(t);
  const signal = calls[0].init.signal as AbortSignal;
  await wait(4999);
  expect(signal.aborted).toBe(false);
  await wait(1);
  expect(signal.aborted).toBe(true);
  calls[0].resolve(answer("cat"));
  await wait(0);
  expect(field(t.species.cat).checked || field(t.species.dog).checked).toBe(false);
  expect(screen.queryByText(t.speciesSuggested)).toBeNull();
  expect(liveRegion()).toBe("");
});
