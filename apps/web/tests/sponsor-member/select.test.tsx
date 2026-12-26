import { fireEvent, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { checkboxes, en, renderIn } from "../sponsorship/helpers";
import { resetEachTest, router } from "../sponsorship/router";
import { apiViews, member } from "./list";

vi.mock("next/navigation", async (original) => (await import("../sponsorship/router")).mockNavigation(original));
const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");
resetEachTest();

const checked = () => checkboxes().filter((box) => box.checked).map((box) => box.value);

test("a member campaign and a demo campaign stay selected together, and Continue sends both", () => {
  renderIn("en", <SponsorDiscoveryPage initial={apiViews} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Help Kiki see" }));
  expect(checked()).toEqual([member.id]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Vaccines for Milo" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Amount in RM" }), { target: { value: "500" } });
  fireEvent.click(screen.getByRole("button", { name: en.Donate.continue }));
  expect(router.push).toHaveBeenCalledWith(`/en/sponsors/review?campaigns=milo-vaccines,${member.id}&amount=500`);
});

test("the URL selects a member campaign, and the sponsor can clear it", () => {
  router.search = `?campaigns=nope,${member.id}&amount=500`;
  renderIn("en", <SponsorDiscoveryPage initial={apiViews} />);
  expect(checked()).toEqual([member.id]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Help Kiki see" }));
  expect(checked()).toEqual([]);
});
