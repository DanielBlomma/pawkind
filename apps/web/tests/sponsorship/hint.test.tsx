import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import { campaignViews, renderIn } from "./helpers";
import { resetEachTest } from "./router";

vi.mock("next/navigation", async (importOriginal) => (await import("./router")).mockNavigation(importOriginal));

const { SponsorDiscoveryPage } = await import("../../components/SponsorDiscoveryPage");

resetEachTest();

test.each([
  ["en", "This web app splits the amount as evenly as possible, in whole sen, over the campaigns that you select."],
  ["ms", "Aplikasi web ini membahagikan jumlah itu sama rata sedapat mungkin, dalam unit satu sen, antara kempen yang anda pilih."],
] as const)("the sponsor form in %s says that the web app splits the amount as evenly as possible in whole sen", (locale, hint) => {
  renderIn(locale, <SponsorDiscoveryPage initial={campaignViews} />);
  expect(screen.getByText(hint)).toBeDefined();
});
