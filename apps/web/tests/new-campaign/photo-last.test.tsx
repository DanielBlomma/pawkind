import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn(), read: vi.fn<(file: File) => Promise<string>>() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: mocks.read }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

import { act, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { messages, renderIn, selectFile } from "./helpers";
import { resetMocks } from "./mocks";
import { jpeg as file, reads, slowRead } from "./slowRead";

resetMocks(mocks);
const t = messages.en.NewCampaign;
beforeEach(() => {
  reads.length = 0;
  mocks.read.mockImplementation(slowRead);
});

test("only the last selected photo counts, also when an earlier photo is read later", async () => {
  renderIn("en", <NewCampaignForm />);
  await selectFile(t.photoLabel, file("first.jpg"));
  await selectFile(t.photoLabel, file("second.jpg"));
  await act(async () => reads[1].resolve("data:image/jpeg;base64,SECOND"));
  await act(async () => reads[0].resolve("data:image/jpeg;base64,FIRST"));
  expect(screen.getByRole("img", { name: t.photoPreview }).getAttribute("src")).toBe("data:image/jpeg;base64,SECOND");
});
