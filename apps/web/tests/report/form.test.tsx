import { vi } from "vitest";

const reportCampaign = vi.hoisted(() => vi.fn());
vi.mock("../../lib/reportCampaign", () => ({ reportCampaign }));

import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReportCampaign } from "../../components/report/ReportCampaign";
import { renderIn } from "../helpers/renderIn";
import { pick, reasons, send, status, t, write } from "./helpers";

afterEach(cleanup);

function open(answer: string) {
  reportCampaign.mockReset().mockResolvedValue(answer);
  renderIn("en", <ReportCampaign campaignId="milo-vaccines" />);
}

test("no reason gives an alert and sends nothing", async () => {
  open("ok");
  await send();
  expect(screen.getByRole("alert").textContent).toBe(t.reasonMissing);
  expect(reportCampaign).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(screen.getByRole("radio", { name: reasons.duplicate }));
});

test("a sent report shows the confirmation in place of the form", async () => {
  open("ok");
  pick("wrong_facts");
  write("The age is wrong.");
  await send();
  expect(reportCampaign).toHaveBeenCalledWith("milo-vaccines", "wrong_facts", "The age is wrong.");
  expect(status()).toBe(t.done);
  expect(screen.queryByRole("button", { name: t.send })).toBeNull();
});

test.each(["notFound", "unavailable"] as const)("the result %s shows its error and no confirmation", async (error) => {
  open(error);
  pick("other");
  await send();
  expect(screen.getByRole("alert").textContent).toContain(t.errors[error]);
  expect(status()).toBe("");
  expect(screen.getByRole("radio", { name: reasons.other })).toHaveProperty("checked", true);
});
