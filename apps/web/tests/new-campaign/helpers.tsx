import { act, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";

/** Shared fixtures and helpers of the new campaign tests. jsdom has no canvas, so the tests mock the photo read. */
export const messages = { en, ms };
export type Texts = typeof en.NewCampaign;
export const photoUrl = "data:image/jpeg;base64,AAAA";
export const pdf = new File(["%PDF-1.4"], "estimate.pdf", { type: "application/pdf" });
export const photo = new File(["photo"], "bobby.jpg", { type: "image/jpeg" });
export const textFile = new File(["x"], "notes.txt", { type: "text/plain" });

export function renderIn(locale: "en" | "ms", node: ReactNode) {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {node}
    </NextIntlClientProvider>,
  );
}

/** The text that a screen reader says as the description of an element: the texts of its aria-describedby ids. */
export function description(element: HTMLElement): string {
  const ids = element.getAttribute("aria-describedby")?.split(" ") ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
}

export const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
export const stepText = (t: Texts, step: number) => t.stepCount.replace("{step}", String(step));
export const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
export const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
export const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } });

export async function selectFile(label: string, file: File) {
  await act(async () => {
    fireEvent.change(field(label), { target: { files: [file] } });
  });
}
