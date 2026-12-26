import { act, fireEvent, screen } from "@testing-library/react";

import { DashboardProvider } from "../../components/DashboardContext";
import { ShareKit } from "../../components/shareKit/ShareKit";
import { demoDashboard } from "../../lib/dashboardScope";
import { messages, renderIn } from "../new-campaign/helpers";

export { messages };

/** The Share kit of milo-vaccines on the demo dashboard, closed. */
export function renderKit(locale: "en" | "ms" = "en") {
  renderIn(
    locale,
    <DashboardProvider value={demoDashboard}>
      <h3 id="card-milo-vaccines">Milo</h3>
      <ShareKit id="milo-vaccines" heading="card-milo-vaccines" animal="Milo" picture="A drawing" />
    </DashboardProvider>,
  );
}

export const details = () => document.querySelector<HTMLDetailsElement>("details.share-kit")!;

/** Opens or closes the kit, as a click on its summary does. */
export async function toggle(open: boolean) {
  await act(async () => {
    details().open = open;
    fireEvent(details(), new Event("toggle"));
  });
}

/** The live region of the wait and the error, and the text of the live regions of the copy (one for each post). */
export const kitStatus = () => details().querySelector(".share-kit-state")!;
export const copyNotes = () => [...details().querySelectorAll(".share-kit-note")].map((note) => note.textContent);
export const copyButton = (name: string) => screen.getAllByRole<HTMLButtonElement>("button", { name });

export function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", { value, configurable: true, writable: true });
}

/** Renders the kit and opens it, with the posts of the mock. */
export async function openKit(locale: "en" | "ms") {
  renderKit(locale);
  await toggle(true);
  await screen.findAllByRole("region");
}

export const click = (button: HTMLButtonElement) => act(async () => fireEvent.click(button));
