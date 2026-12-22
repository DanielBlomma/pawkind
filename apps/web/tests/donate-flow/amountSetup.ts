import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

import { findCampaignView } from "../../lib/campaigns";

export const milo = findCampaignView("milo-vaccines")!;

/** Clears the router mock of the test file and the spy of replaceState before each test, and gives the spy. */
export function setUpAmountStep(router: { push: ReturnType<typeof vi.fn>; search: string }) {
  const replaceState = vi.spyOn(window.history, "replaceState");
  beforeEach(() => {
    router.push.mockClear();
    router.search = "";
    replaceState.mockClear();
  });
  afterEach(cleanup);
  return replaceState;
}
