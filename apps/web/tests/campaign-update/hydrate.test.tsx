import { NextIntlClientProvider } from "next-intl";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";

import { UpdateForm } from "../../components/campaignUpdate/UpdateForm";
import { messages } from "../new-campaign/helpers";

// B-14 K1: before the scripts load, a native submit would lose the text, so the server HTML has the controls disabled.
test("the server HTML has the text field, the photo input and Preview disabled", () => {
  const html = renderToString(
    <NextIntlClientProvider locale="en" messages={messages.en}>
      <UpdateForm campaignId="milo-vaccines" campaignName="Vaccines for Milo" />
    </NextIntlClientProvider>,
  );
  const page = new DOMParser().parseFromString(html, "text/html");
  expect(page.querySelector("textarea")?.disabled).toBe(true);
  expect(page.querySelector<HTMLInputElement>("input[type=file]")?.disabled).toBe(true);
  expect(page.querySelector<HTMLButtonElement>("button[type=submit]")?.disabled).toBe(true);
});
