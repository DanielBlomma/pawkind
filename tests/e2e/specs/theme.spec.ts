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
    h(Checkbox, { label: "Disabled checkbox", disabled: true }),
    h(Checkbox, { label: "Disabled checked checkbox", disabled: true, defaultChecked: true }),
    h(Radio, { label: "Disabled radio", name: "specimen-radio", disabled: true }),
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

function failOnConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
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
        const errors = failOnConsoleErrors(page);
        await page.goto(`/${locale}${path}`);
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
          const listed = contrastPairs.some(
            (listedPair) => fgTokens.includes(listedPair.foreground) && bgTokens.includes(listedPair.background),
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

  test(`K2: in theme ${theme}, each native checkbox and radio, also a disabled one, has 3:1 or more on its background`, async ({ page }) => {
    await page.goto("/en");
    await selectTheme(page, theme);
    await showSpecimens(page);
    const controls = page.locator("main input[type=checkbox], main input[type=radio]");
    expect(await controls.count()).toBeGreaterThanOrEqual(7);
    const problems: string[] = [];
    for (const control of await controls.all()) {
      // The browser draws the native control, so the test reads the pixels of a screenshot of the control.
      const png = (await control.screenshot()).toString("base64");
      const ratio = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const channel = (value: number) => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        let darkest = 1;
        let lightest = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const luminance = 0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]);
          darkest = Math.min(darkest, luminance);
          lightest = Math.max(lightest, luminance);
        }
        return (lightest + 0.05) / (darkest + 0.05);
      }, png);
      const name = await control.evaluate((input) => input.closest("label")?.textContent ?? "");
      if (ratio < 3) problems.push(`${name}: ${ratio.toFixed(2)}:1`);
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
