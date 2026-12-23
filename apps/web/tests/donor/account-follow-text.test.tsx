import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";

const mocks = vi.hoisted(() => ({ setFollow: vi.fn() }));
vi.mock("../../lib/donorActions", () => ({ setFollow: mocks.setFollow }));
const { AccountFollow } = await import("../../components/AccountFollow");
afterEach(() => [cleanup(), vi.clearAllMocks()]);

const follow = { campaignId: "milo-vaccines", animal: "Milo", followed: false, failed: false, onSaved: () => {} };

test.each([
  ["en", "You follow Milo. See the updates in My animals."],
  ["ms", "Anda mengikuti Milo. Lihat berita dalam Haiwan saya."],
] as const)("%s: the status says that the account keeps the follow, not the browser", async (locale, status) => {
  mocks.setFollow.mockResolvedValue(true);
  renderIn(locale, <AccountFollow {...follow} />);
  await act(async () => fireEvent.click(screen.getByRole("button")));
  expect(screen.getByRole("status").textContent).toBe(status);
});
