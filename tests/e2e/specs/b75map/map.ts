import type { Page } from "@playwright/test";

/** The seed shelters of the map, north to south (the rows 01 to 04), with the name of their place in en. */
export const seed = [
  { id: "island-animal-rescue", name: "Island Animal Rescue", place: "Penang" },
  { id: "selangor-stray-care", name: "Selangor Stray Care", place: "Selangor" },
  { id: "paws-haven-kl", name: "Paws Haven KL", place: "Kuala Lumpur" },
  { id: "johor-furry-friends", name: "Johor Furry Friends", place: "Johor" },
];

/** The parts of the map chapter of Discover (B-75). */
export function mapParts(page: Page) {
  const map = page.locator("#map");
  return {
    map,
    dots: map.locator(".map-dot"),
    rows: map.locator(".map-row"),
    row: (id: string) => map.locator(`li[data-shelter="${id}"] .map-row`),
    pressed: map.locator('[aria-pressed="true"]'),
    card: map.locator(".map-card-name"),
    link: map.locator(".map-card-link"),
  };
}
