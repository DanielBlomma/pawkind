import { vi } from "vitest";

const reportCampaign = vi.hoisted(() => vi.fn());
vi.mock("../../lib/reportCampaign", () => ({ reportCampaign }));

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReportCampaign } from "../../components/report/ReportCampaign";
import { renderIn } from "../helpers/renderIn";
import { controls, note, pick, send, status, t, write } from "./helpers";

afterEach(cleanup);
const report = <ReportCampaign campaignId="milo-vaccines" />;
const closed = [false, false, false, false, false, false];

test("the controls wait for the request, and a second send makes no second request", async () => {
  let answer: (result: string) => void = () => {};
  reportCampaign.mockReset().mockReturnValue(new Promise((resolve) => (answer = resolve)));
  renderIn("en", report);
  pick("duplicate");
  await send();
  expect(controls()).toEqual(closed.map(() => true));
  fireEvent.submit(document.querySelector("form")!);
  expect(reportCampaign).toHaveBeenCalledTimes(1);
  await act(async () => answer("unavailable"));
  expect(controls()).toEqual(closed);
});

test("a failed call of the action is unavailable, keeps the values and shows no confirmation", async () => {
  reportCampaign.mockReset().mockRejectedValue(new TypeError("Failed to fetch"));
  renderIn("en", report);
  pick("duplicate");
  write("Same as Bella.");
  await send();
  expect(screen.getByRole("alert").textContent).toContain(t.errors.unavailable);
  expect(status()).toBe("");
  expect(note()).toHaveProperty("value", "Same as Bella.");
  expect(controls()).toEqual(closed);
});
