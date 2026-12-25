import { act, cleanup } from "@testing-library/react";
import { expect } from "vitest";

/** The shelter leaves for the dashboard, then the slow save ends. The address of the dashboard stays. */
export async function leave(answer: () => void) {
  cleanup();
  history.replaceState(null, "", "/en/shelters/demo");
  await act(async () => answer());
  expect(location.pathname).toBe("/en/shelters/demo");
}
