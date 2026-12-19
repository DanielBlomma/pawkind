import { act, fireEvent, screen, within } from "@testing-library/react";

import en from "../../messages/en.json";

export const t = en.Moderation;

/** The queue item with this heading. */
export const item = (name: string) => screen.getByRole("heading", { name }).closest("li") as HTMLElement;

/** Pushes a button of the item and waits for the request. */
export const push = (name: string, button: string) =>
  act(async () => fireEvent.click(within(item(name)).getByRole("button", { name: button })));

/** Types a reason into the field of the item. */
export const write = (name: string, value: string) =>
  fireEvent.change(within(item(name)).getByLabelText(t.reasonLabel), { target: { value } });
