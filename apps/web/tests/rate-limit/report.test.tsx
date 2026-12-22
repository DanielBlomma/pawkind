import { vi } from "vitest";

const report = vi.hoisted(() => vi.fn());
vi.mock("../../lib/reportCampaign", () => ({ reportCampaign: report }));

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReportCampaign } from "../../components/report/ReportCampaign";
import { renderIn } from "../helpers/renderIn";
import { messages } from "../new-campaign/helpers";

afterEach(cleanup);

/** B-33: the rate limit of the API gives an alert that a screen reader says, and no confirmation. */
test.each(["en", "ms"] as const)("in %s, a report above the limit shows the too-many alert", async (locale) => {
  report.mockReset().mockResolvedValue("tooMany");
  renderIn(locale, <ReportCampaign campaignId="milo-vaccines" />);
  fireEvent.click(screen.getAllByRole("radio")[0]);
  await act(async () => fireEvent.click(screen.getByRole("button")));
  expect(screen.getByRole("alert").textContent).toBe(messages[locale].Report.tooMany);
  expect(screen.getByRole("status", { hidden: true }).textContent).toBe("");
});
