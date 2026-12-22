import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DonateReviewPage } from "../../components/DonateReviewPage";
import { renderIn, text } from "../helpers/renderIn";
import { milo } from "./amountSetup";
import { buttons, checked, reviewCases } from "./reviewCases";

afterEach(cleanup);

test.each(reviewCases)("in $locale, DuitNow QR is the default: the QR code, the amount, the campaign and the label", (c) => {
  renderIn(c.locale, <DonateReviewPage view={milo} amount={25.5} method="duitnow_qr" locked={false} />);
  expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual([c.title]);
  expect([...document.querySelectorAll(".donate-summary dt, .donate-summary dd")].map(text)).toEqual(c.rows);
  const group = screen.getByRole("group", { name: c.legend });
  expect(within(group).getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual(c.methods);
  expect(checked()).toEqual([true, false]);
  const panel = document.querySelector(".donate-qr")!;
  expect(within(panel as HTMLElement).getByRole("img", { name: c.qr })).toBeDefined();
  expect([...panel.querySelectorAll("p")].map(text)).toEqual([c.label, "RM 25.50", c.rows[4]]);
  expect(screen.queryAllByRole("textbox")).toEqual([]);
  expect(buttons()).toEqual([c.paid]);
});

test.each(reviewCases)("in $locale, the simulated card hides the QR code and keeps the Confirm button", (c) => {
  renderIn(c.locale, <DonateReviewPage view={milo} amount={25.5} method="duitnow_qr" locked={false} />);
  fireEvent.click(screen.getByRole("radio", { name: c.methods[1] }));
  expect(checked()).toEqual([false, true]);
  expect(screen.queryByRole("img")).toBeNull();
  expect(screen.queryByText(c.label)).toBeNull();
  expect(buttons()).toEqual([c.confirm]);
});
