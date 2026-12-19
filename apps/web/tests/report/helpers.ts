import { act, fireEvent, screen } from "@testing-library/react";

import en from "../../messages/en.json";

export const t = en.Report;
export const reasons = en.Moderation.reasons;

/** The disabled state of each control of the report form: 4 radios, the note and Send report. */
export const controls = () =>
  Array.from(document.querySelectorAll("input, textarea, button"), (el) => (el as HTMLInputElement).disabled);
export const pick = (reason: keyof typeof reasons) =>
  fireEvent.click(screen.getByRole("radio", { name: reasons[reason] }));
export const note = () => screen.getByLabelText(t.noteLabel);
export const write = (text: string) => fireEvent.change(note(), { target: { value: text } });
export const send = () => act(async () => fireEvent.click(screen.getByRole("button", { name: t.send })));
/** The confirmation region. It is always in the details, also when the details are closed. */
export const status = () => screen.getByRole("status", { hidden: true }).textContent;
