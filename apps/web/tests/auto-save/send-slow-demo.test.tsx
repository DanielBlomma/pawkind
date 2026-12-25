import { vi } from "vitest";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), useRouter: () => mocks }));

import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "vitest";

import { demoKey } from "../../lib/demo/demoStore";
import { area, messages, openEditor } from "../draft-editor/helpers";
import { demoCampaigns } from "../helpers/demoStore";
import { button } from "../new-campaign/helpers";
import { slow, slowStore } from "./slow";

const t = messages.en.DraftEditor;
beforeEach(() => (sessionStorage.clear(), localStorage.clear(), mocks.push.mockReset()));
afterEach(cleanup);

test("in the demo, Send just after the last key, with a slow store, sends the campaign", async () => {
  openEditor("en");
  void navigator.locks.request(demoKey, slowStore);
  fireEvent.change(area(t.parts.title), { target: { value: "Typed" } });
  fireEvent.click(button(t.send));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledTimes(1), slow);
  expect(demoCampaigns()).toMatchObject([{ status: "waiting", parts: { title: "Typed" } }]);
});
