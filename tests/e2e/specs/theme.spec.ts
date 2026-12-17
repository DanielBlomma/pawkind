import { expect, test, type Page } from "@playwright/test";
import { Fragment, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  Button,
  Checkbox,
  contrastPairs,
  contrastRatio,
  Radio,
  Select,
  StatusMessage,
  TextField,
  themes,
  type ThemeName,
} from "../../../packages/design-system/src/index";
import { locales, pages } from "./pages";

const themeNames = Object.keys(themes) as ThemeName[];
const widths = [1280, 390];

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

async function showSpecimens(page: Page) {
  await page.evaluate((html) => document.querySelector("main")!.insertAdjacentHTML("afterbegin", html), specimens);
}

/** Selects the theme with the theme select in the header, as a user does. */
async function selectTheme(page: Page, theme: ThemeName) {
  await page.getByRole("banner").getByRole("combobox").selectOption(theme);
  const html = page.locator("html");
  // The default theme is on :root, so the app can remove the attribute for it.
  await (theme === "default" ? expect(html).not.toHaveAttribute("data-theme", /./) : expect(html).toHaveAttribute("data-theme", theme));
}

/**
 * The console errors of the page. With document404, except one native 404 message of the document itself (the test loads the page once).
 * A second message of the same kind (for example an image with the URL of the page) and each other error stay in the list.
 */
function failOnConsoleErrors(page: Page, document404 = false) {
  const errors: string[] = [];
  let allowed = document404 ? 1 : 0;
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const { url, lineNumber, columnNumber } = message.location();
    const native404 = message.text() === "Failed to load resource: the server responded with a status of 404 (Not Found)";
    if (allowed > 0 && native404 && url === page.url() && lineNumber === 0 && columnNumber === 0) {
      allowed--;
      return;
    }
    errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Each visible text, icon and border with its colour and the colour of the first background behind it. */
function renderedPairs(page: Page) {
  return page.evaluate(() => {
    const background = (start: Element | null) => {
      for (let element = start; element; element = element.parentElement) {
        const colour = getComputedStyle(element).backgroundColor;
        if (colour !== "rgba(0, 0, 0, 0)") return colour;
      }
      return getComputedStyle(document.documentElement).backgroundColor;
    };
    const name = (element: Element) =>
      `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""} "${element.textContent?.trim().slice(0, 30)}"`;
    const found: { kind: "text" | "large-text" | "ui"; foreground: string; background: string; where: string }[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2 || style.visibility === "hidden" || element.closest("[aria-hidden=true]:not(svg)")) continue;
      if ([...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) {
        const size = parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
        found.push({ kind: large ? "large-text" : "text", foreground: style.color, background: background(element), where: name(element) });
      }
      // The value of a text field and the selected option of a select are text too.
      const value =
        element instanceof HTMLInputElement && !["checkbox", "radio", "hidden"].includes(element.type)
          ? element.value
          : element instanceof HTMLSelectElement
            ? element.selectedOptions[0]?.text
            : "";
      if (value?.trim()) {
        found.push({ kind: "text", foreground: style.color, background: background(element), where: name(element) });
      }
      if (element.tagName === "svg") {
        found.push({ kind: "ui", foreground: style.color, background: background(element), where: name(element) });
      }
      for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
        if (parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none") {
          found.push({ kind: "ui", foreground: style[`border${side}Color`], background: background(element.parentElement), where: name(element) });
        }
      }
    }
    return found;
  });
}

/** "rgb(15, 92, 85)" to "#0F5C55". A colour with transparency is not supported, so the test fails. */
function hex(colour: string) {
  const parts = colour.match(/[\d.]+/g)!.map(Number);
  expect(parts.length === 3 || parts[3] === 1, `colour with transparency: ${colour}`).toBe(true);
  return `#${parts
    .slice(0, 3)
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

for (const theme of themeNames) {
  const tokensOf = (colour: string) =>
    Object.entries(themes[theme])
      .filter(([, value]) => value.toUpperCase() === colour)
      .map(([token]) => token);

  for (const locale of locales) {
    for (const path of pages) {
      test(`K1 K2: /${locale}${path} in theme ${theme}: each rendered colour pair is in the contrast list and has the contrast of its use`, async ({ page }) => {
        // The page of an unknown campaign has the 404 status by design (B-44).
        const notFound = path === "/campaigns/no-such-campaign";
        const errors = failOnConsoleErrors(page, notFound);
        const response = await page.goto(`/${locale}${path}`);
        if (notFound) expect(response?.status()).toBe(404);
        await selectTheme(page, theme);
        await showSpecimens(page);
        const form = page.locator("main form");
        if (await form.count()) await form.getByRole("button").last().click(); // The success status after a submit.

        const problems: string[] = [];
        for (const pair of await renderedPairs(page)) {
          const foreground = hex(pair.foreground);
          const background = hex(pair.background);
          const ratio = contrastRatio(foreground, background);
          const minimum = pair.kind === "text" ? 4.5 : 3;
          const fgTokens = tokensOf(foreground);
          const bgTokens = tokensOf(background);
          // A text must be in the list as a text pair. A text pair also covers an icon or a border (4.5:1 is more than 3:1).
          const kinds = { text: ["text"], "large-text": ["text", "large-text"], ui: ["text", "large-text", "ui"] }[pair.kind];
          const listed = contrastPairs.some(
            (listedPair) =>
              fgTokens.includes(listedPair.foreground) &&
              bgTokens.includes(listedPair.background) &&
              kinds.includes(listedPair.kind),
          );
          if (ratio < minimum) problems.push(`${pair.kind} ${foreground} on ${background} is ${ratio.toFixed(2)}:1 at ${pair.where}`);
          if (!listed) problems.push(`${pair.kind} ${foreground} [${fgTokens}] on ${background} [${bgTokens}] is not in contrastPairs at ${pair.where}`);
        }
        expect([...new Set(problems)]).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  }

  test(`K2: in theme ${theme}, each control that the keyboard reaches has a focus outline with 3:1 or more`, async ({ page }) => {
    const errors = failOnConsoleErrors(page);
    await page.goto("/en");
    await selectTheme(page, theme);
    await showSpecimens(page);
    await page.locator("body").click({ position: { x: 1, y: 1 } });

    const reached: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element || element === document.body) return null;
        const style = getComputedStyle(element);
        let background = "rgba(0, 0, 0, 0)";
        for (let parent = element.parentElement; parent && background === "rgba(0, 0, 0, 0)"; parent = parent.parentElement) {
          background = getComputedStyle(parent).backgroundColor;
        }
        const label = element.id ? document.querySelector(`label[for="${element.id}"]`)?.textContent : null;
        return {
          name: `${element.tagName.toLowerCase()} "${label ?? element.closest("label")?.textContent ?? element.textContent?.trim()}"`,
          style: style.outlineStyle,
          width: parseFloat(style.outlineWidth),
          colour: style.outlineColor,
          background,
        };
      });
      if (!focus || reached.includes(focus.name)) break;
      reached.push(focus.name);
      expect(focus.style, focus.name).not.toBe("none");
      expect(focus.width, focus.name).toBeGreaterThanOrEqual(2);
      expect(contrastRatio(hex(focus.colour), hex(focus.background)), focus.name).toBeGreaterThanOrEqual(3);
    }
    // The header, the field with an error, the form controls and the footer, but not the disabled controls.
    expect(reached).toContainEqual(expect.stringContaining('input "Field with an error'));
    expect(reached).toContainEqual(expect.stringContaining("button"));
    expect(reached.filter((name) => name.includes("Disabled"))).toEqual([]);
    expect(reached.length).toBeGreaterThan(10);
    expect(errors).toEqual([]);
  });

  test(`K2: in theme ${theme}, each native checkbox and radio, also a disabled one, has a boundary and a checked mark with 3:1 or more`, async ({ page }) => {
    await page.goto("/en");
    await selectTheme(page, theme);
    await showSpecimens(page);
    const controls = page.locator("main input[type=checkbox], main input[type=radio]");
    expect(await controls.count()).toBeGreaterThanOrEqual(9);
    const problems: string[] = [];
    for (const control of await controls.all()) {
      // The browser draws the native control, so the test reads the pixels of a picture of the control and 4 px around it.
      await control.scrollIntoViewIfNeeded();
      const box = (await control.boundingBox())!;
      const pad = 4;
      const png = await page.screenshot({ clip: { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad } });
      const result = await page.evaluate(
        async ({ data, pad }) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const [width, height] = [image.width, image.height];
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(0, 0, width, height).data;
          const channel = (value: number) => {
            const c = value / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          };
          const luminance = (x: number, y: number) => {
            const i = (Math.round(y) * width + Math.round(x)) * 4;
            return 0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]);
          };
          const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          // The boundary: on each side, from the background outside the control to 4 px into the control.
          const outside = luminance(1, 1);
          const [midX, midY] = [width / 2, height / 2];
          const sides = {
            left: Array.from({ length: pad + 4 }, (_, i) => luminance(i, midY)),
            right: Array.from({ length: pad + 4 }, (_, i) => luminance(width - 1 - i, midY)),
            top: Array.from({ length: pad + 4 }, (_, i) => luminance(midX, i)),
            bottom: Array.from({ length: pad + 4 }, (_, i) => luminance(midX, height - 1 - i)),
          };
          const boundary = Math.min(...Object.values(sides).map((line) => Math.max(...line.map((l) => ratio(l, outside)))));
          // The checked mark: the pixels inside the boundary that have 3:1 or more on the most frequent inside colour.
          const inside: number[] = [];
          for (let y = pad + 5; y < height - pad - 5; y++) for (let x = pad + 5; x < width - pad - 5; x++) inside.push(luminance(x, y));
          const counts = new Map<number, number>();
          for (const l of inside) counts.set(Math.round(l * 200), (counts.get(Math.round(l * 200)) ?? 0) + 1);
          const fill = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0] / 200;
          const mark = inside.filter((l) => ratio(l, fill) >= 3).length;
          return { boundary, mark };
        },
        { data: png.toString("base64"), pad },
      );
      const { name, checked } = await control.evaluate((input) => ({
        name: input.closest("label")?.textContent ?? "",
        checked: (input as HTMLInputElement).checked,
      }));
      if (result.boundary < 3) problems.push(`${name}: boundary ${result.boundary.toFixed(2)}:1`);
      if (checked && result.mark < 15) problems.push(`${name}: checked mark has ${result.mark} pixels with 3:1`);
    }
    expect(problems).toEqual([]);
  });

  for (const locale of locales) {
    test(`K6: /${locale} in theme ${theme}: each status shows an icon and a text, not only a colour`, async ({ page }) => {
      const errors = failOnConsoleErrors(page);
      await page.goto(`/${locale}`);
      await selectTheme(page, theme);
      await showSpecimens(page);
      await page.locator("main form").getByRole("button").last().click();

      // The notice and the result of the page, the four tones and the field errors.
      const statuses = page.locator("main .pk-status, main .pk-error");
      await expect(statuses).toHaveCount(8);
      for (const status of await statuses.all()) {
        const icon = status.locator("svg[data-icon]").first();
        await expect(icon).toBeVisible();
        const box = (await icon.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(16);
        expect(box.height).toBeGreaterThanOrEqual(16);
        const text = status.locator(".pk-status__title, span:not(:has(svg))").first();
        await expect(text).toBeVisible();
        await expect(text).not.toHaveText(/^\s*$/);
      }
      // Each tone has its own icon shape, so the tones differ also without colour.
      const shapes = await page
        .locator("main .pk-status > svg")
        .evaluateAll((icons) => icons.map((icon) => `${icon.getAttribute("data-icon")}:${icon.innerHTML}`));
      expect(new Set(shapes.map((shape) => shape.split(":")[0])).size).toBe(4);
      expect(new Set(shapes).size).toBe(4);
      expect(errors).toEqual([]);
    });
  }

  test(`K2 K6: pictures of the error, disabled and status states in theme ${theme}`, async ({ page }) => {
    test.skip(!process.env.BEVIS_DIR, "Pictures only for the proof (BEVIS_DIR)");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/en");
      await selectTheme(page, theme);
      await showSpecimens(page);
      await page.locator("main form").getByRole("button").last().click();
      await page.locator("#specimens").screenshot({ path: `${process.env.BEVIS_DIR}/k2-${theme}-${width}.png` });
      await page.locator("main").screenshot({ path: `${process.env.BEVIS_DIR}/k6-${theme}-${width}.png` });
    }
  });
}
