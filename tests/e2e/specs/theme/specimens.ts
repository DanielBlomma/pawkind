import type { Page } from "@playwright/test";
import { Fragment, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Button, Checkbox, Radio, Select, StatusMessage, TextField } from "../../../../packages/design-system/src/index";

/** The states that no page shows yet: the real components with the real CSS, put into the page by the test. */
const specimens = renderToStaticMarkup(
  h(
    "div",
    { id: "specimens" },
    h(TextField, { label: "Field with an error", hint: "A hint", error: "An error text", defaultValue: "abc" }),
    h(Select, { label: "Select with an error", error: "An error text" }, h("option", null, "One")),
    h(TextField, { label: "Disabled field", disabled: true, defaultValue: "abc" }),
    h(Checkbox, { label: "Checked checkbox", defaultChecked: true }),
    h(Checkbox, { label: "Disabled checkbox", disabled: true }),
    h(Checkbox, { label: "Disabled checked checkbox", disabled: true, defaultChecked: true }),
    h(Radio, { label: "Disabled radio", name: "specimen-radio", disabled: true }),
    h(Radio, { label: "Disabled checked radio", name: "specimen-checked-radio", disabled: true, defaultChecked: true }),
    h(
      "p",
      null,
      h(Button, { disabled: true }, "Disabled button"),
      " ",
      h(Button, { variant: "secondary", disabled: true }, "Disabled secondary"),
    ),
    h(
      Fragment,
      null,
      ...(["info", "success", "warning", "danger"] as const).map((tone) =>
        h(StatusMessage, { key: tone, tone, title: `Status ${tone}` }, h("p", null, "Body text")),
      ),
    ),
  ),
);

export async function showSpecimens(page: Page) {
  await page.evaluate((html) => document.querySelector("main")!.insertAdjacentHTML("afterbegin", html), specimens);
}
