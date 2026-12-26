import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { DonatePage } from "../../components/DonatePage";
import { DonateReceiptPage } from "../../components/DonateReceiptPage";
import { DonateReviewPage } from "../../components/DonateReviewPage";
import type { StepView } from "../../lib/campaignStep";
import { saveReceipt } from "../../lib/saveReceipt";
import { renderIn } from "../helpers/renderIn";
import { member } from "./member";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const ref = "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80";
const { animal, shelter, ...campaign } = member;
const view = { campaign, animal, shelter } as StepView;
beforeEach(() => void saveReceipt(ref, { campaignId: member.id, amount: 20 }));
afterEach(cleanup);

/** The lang of each element with only the campaign name. */
const langs = () => screen.getAllByText("Help Kiki see").map((element) => element.getAttribute("lang"));
const pages = [
  { name: "donate", node: <DonatePage view={view} />, count: 1 },
  { name: "review", node: <DonateReviewPage view={view} amount={20} method="duitnow_qr" locked={false} />, count: 2 },
  { name: "receipt", node: <DonateReceiptPage view={view} reference={ref} />, count: 2 },
];

// #3389: the translation failed, so the ms page shows the original name in English.
test.each(pages)("the ms $name page gives lang en to each original campaign name", ({ node, count }) => {
  renderIn("ms", node);
  expect(langs()).toEqual(Array(count).fill("en"));
});

test.each(pages)("the en $name page gives no lang to the campaign name", ({ node }) => {
  const { container } = renderIn("en", node);
  expect(container.textContent).toContain("Help Kiki see");
  expect(container.querySelectorAll("[lang]")).toHaveLength(0);
});
