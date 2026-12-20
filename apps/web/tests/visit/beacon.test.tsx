import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { VisitEvents } from "../../components/VisitEvents";

const beacon = vi.fn((url: string, body: string) => Boolean(url && body));
beforeEach(() => {
  sessionStorage.setItem("pawkind-visit", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b");
  Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });
});
afterEach(() => {
  cleanup();
  beacon.mockClear();
});

function page() {
  render(
    <div data-campaign="milo-vaccines">
      <VisitEvents />
      <a href="#card" data-visit="click">
        <span>Milo</span>
      </a>
      <button data-visit="share">Share</button>
      <button>Other</button>
    </div>,
  );
}

test("a push on a card or on Share sends one beacon with the kind, the campaign and the tab id", () => {
  page();
  fireEvent.click(screen.getByText("Milo"));
  fireEvent.click(screen.getByRole("button", { name: "Share" }));
  expect(beacon.mock.calls.map(([url, body]) => [url, JSON.parse(String(body))])).toEqual(
    ["click", "share"].map((kind) => [
      "/api/events",
      { kind, campaignId: "milo-vaccines", session: "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b" },
    ]),
  );
});

test("a push on another control sends no beacon, and a failed beacon gives no error", () => {
  page();
  fireEvent.click(screen.getByRole("button", { name: "Other" }));
  expect(beacon).not.toHaveBeenCalled();
  beacon.mockImplementationOnce(() => {
    throw new TypeError("No beacon");
  });
  expect(() => fireEvent.click(screen.getByRole("button", { name: "Share" }))).not.toThrow();
});
