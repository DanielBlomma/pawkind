import { act, fireEvent, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import en from "../../messages/en.json";

export const t = en.Donor;
export const receipt = {
  reference: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80",
  campaignId: "milo-vaccines",
  amount: 20,
  date: "2026-12-22",
  claimToken: "tok",
};
export const animal = { id: "milo", name: "Milo" };
/** A sign-up with the receipt and the Follow in the new account. */
export const saved = { claimed: true, followSaved: true };

export const field = (name: string) => screen.getByLabelText(name, { exact: false }) as HTMLInputElement;

/** Types the email and the password of the account form of the receipt, and pushes the button. */
export async function submit(email: string, password: string) {
  fireEvent.change(field(t.email), { target: { value: email } });
  fireEvent.change(field(t.password), { target: { value: password } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: t.submit })));
}

/** A node with the en messages, for a rerender. */
export const inEn = (node: ReactNode) => (
  <NextIntlClientProvider locale="en" messages={en}>
    {node}
  </NextIntlClientProvider>
);
