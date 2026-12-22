import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { DonateReviewPage } from "../../components/DonateReviewPage";
import { renderIn } from "../helpers/renderIn";
import { milo } from "./amountSetup";
import { checked } from "./reviewCases";

afterEach(cleanup);

test("a review URL with a key keeps its method, and the donor cannot change it", () => {
  renderIn("en", <DonateReviewPage view={milo} amount={20} method="card" locked />);
  expect(checked()).toEqual([false, true]);
  expect(screen.getAllByRole("radio").map((radio) => (radio as HTMLInputElement).disabled)).toEqual([true, true]);
});
