import { act, fireEvent, screen } from "@testing-library/react";

import en from "../../messages/en.json";

export const t = en.Signup;
export const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
export const name = () => field(t.shelterName);
export const email = () => field(t.email);
export const password = () => field(t.password);
export const submit = () => screen.getByRole("button", { name: t.submit });

/** Types the three fields and pushes Sign up. */
export async function fillAndSubmit(values: [string, string, string]) {
  [name(), email(), password()].forEach((input, index) => fireEvent.change(input, { target: { value: values[index] } }));
  await act(async () => fireEvent.click(submit()));
}
