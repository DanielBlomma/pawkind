import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { fireEvent, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { demoCampaigns } from "../helpers/demoStore";
import { fillToReview } from "./flow";
import { button, heading, messages, renderIn, stepText } from "./helpers";
import { resetMocks } from "./mocks";

resetMocks(mocks);
const t = messages.en.NewCampaign;

test("Back is closed while the dashboard opens, so Save, Back, Continue and Save make one Draft", async () => {
  renderIn("en", <NewCampaignForm />);
  await fillToReview(t);
  // The router is a mock, so the dashboard does not open: the same as a slow dashboard request.
  fireEvent.click(button(t.save));
  expect(button(t.back).disabled).toBe(true);
  fireEvent.click(button(t.back));
  expect(heading()).toContain(stepText(t, 3));
  fireEvent.click(button(t.save));
  await waitFor(() => expect(mocks.push).toHaveBeenCalled());
  expect(demoCampaigns()).toHaveLength(1);
  expect(mocks.push).toHaveBeenCalledTimes(1);
});
