import { fireEvent, screen } from "@testing-library/react";

/** The Discover list shows the first 4 cards. A push on "See all N campaigns" shows all cards. */
export const firstCards = 4;

export function seeAll() {
  fireEvent.click(screen.getByRole("button", { name: /^(See all|Lihat semua)/ }));
}
