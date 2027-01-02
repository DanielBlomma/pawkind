import type { Page } from "@playwright/test";

import type { SceneClock } from "./clock";
import { show } from "./viewer";

/** Scene 1: the Discover page. */
export async function need(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const heading = (name: string, level: number) => main.getByRole("heading", { name, exact: true, level });
  await clock.step("PawKind is a web app", () => page.goto(clock.scene.page), heading("Every animal has a story. Help write the next scene.", 1), main.getByText("Demo", { exact: true }).first());
  const map = main.getByRole("group", { name: /^Map of Peninsular Malaysia with 4 shelter places/ });
  await clock.step("We made it for shelters", () => show(map), ...["Penang", "Selangor", "Kuala Lumpur", "Johor"].map((place) => map.getByRole("button", { name: place })));
  await clock.step("Each campaign shows one need", () => show(heading("Vaccines for Milo", 3).first()), heading("Vaccines for Milo", 3).first());
  await clock.step("Donors give small gifts", () => show(heading("Find an animal to help", 2)), main.getByRole("heading", { name: "Vaccines for Milo", level: 3 }).last());
}
