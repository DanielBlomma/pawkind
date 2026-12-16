import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, test as base, type Locator, type Page } from "@playwright/test";

import { settings } from "../../../apps/web/lib/settings";
import { saveSettings, settingModes } from "./pages";

/** The tester proof of B-42: each demo drawing shows in full, in the files and in the app. */

const demoDir = path.join(import.meta.dirname, "../../../apps/web/public/demo");
const drawings = readdirSync(demoDir)
  .filter((name) => name.endsWith(".svg"))
  .sort();

// Each test fails on a console error or a page error.
const test = base.extend<{ errors: void }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(`${message.text()} ${message.location().url}`);
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

test.describe("K1: each demo drawing stays fully inside its viewBox", () => {
  test("the demo folder has the cat, the dog and the rabbit", () => {
    expect(drawings).toEqual(["cat.svg", "dog.svg", "rabbit.svg"]);
  });

  for (const name of drawings) {
    test(`${name}: Chromium draws no pixel outside the viewBox`, async ({ page }) => {
      const svg = readFileSync(path.join(demoDir, name), "utf8");
      // Chromium draws the file with 40 units of space around the viewBox. Each pixel in that space is a cut part.
      const result = await page.evaluate(async (text) => {
        const root = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
        const [x, y, w, h] = (root.getAttribute("viewBox") ?? "").split(/\s+/).map(Number);
        const pad = 40;
        const scale = 8;
        const width = (w + 2 * pad) * scale;
        const height = (h + 2 * pad) * scale;
        root.setAttribute("viewBox", `${x - pad} ${y - pad} ${w + 2 * pad} ${h + 2 * pad}`);
        root.setAttribute("width", String(width));
        root.setAttribute("height", String(height));
        const blob = new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" });
        const image = new Image();
        image.src = URL.createObjectURL(blob);
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const data = context.getImageData(0, 0, width, height).data;
        // 1 device px of tolerance for the anti-alias at the edge of the viewBox (1/8 unit).
        const inner = { left: pad * scale - 1, top: pad * scale - 1, right: (pad + w) * scale + 1, bottom: (pad + h) * scale + 1 };
        let outside = 0;
        const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
        for (let py = 0; py < height; py++) {
          for (let px = 0; px < width; px++) {
            if (px >= inner.left && px < inner.right && py >= inner.top && py < inner.bottom) continue;
            if (data[(py * width + px) * 4 + 3] === 0) continue;
            outside++;
            box.left = Math.min(box.left, px / scale - pad + x);
            box.top = Math.min(box.top, py / scale - pad + y);
            box.right = Math.max(box.right, (px + 1) / scale - pad + x);
            box.bottom = Math.max(box.bottom, (py + 1) / scale - pad + y);
          }
        }
        return { outside, box, viewBox: [x, y, w, h], drawn: data.some((value, index) => index % 4 === 3 && value > 0) };
      }, svg);
      expect(result.drawn, `${name} draws pixels`).toBe(true);
      expect(result, `${name}: pixels outside the viewBox ${result.viewBox.join(" ")}`).toMatchObject({ outside: 0 });
    });
  }
});

// K2: the browse cards and the campaign pages show the full drawing.
const widths = [320, 390, 1280];
const locales = ["en", "ms"] as const;
const modes = [
  { name: "standard", storage: {} },
  { name: "high contrast", storage: { [settings.contrast.key]: settings.contrast.on } },
  { name: "large text", storage: { [settings.largeText.key]: settings.largeText.on } },
  settingModes[1],
] as const;
const campaigns = { cat: "milo-vaccines", dog: "bella-leg-surgery", rabbit: "coco-food" } as const;
const longTitle =
  "A very long demo campaign title for a shelter animal that needs food, medicine and a safe place to stay " +
  "Pneumonoultramicroscopicsilicovolcanoconiosis and much more care for many weeks after the surgery";

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the element. */
async function proof(page: Page, name: string, at: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

/**
 * The image as the user sees it (an element screenshot) must show the full drawing:
 * - each animal pixel of a reference drawing at the same size has the same color in the screenshot, and
 * - a ring 2 px inside the edges (without the round corners) has only the background color of the drawing.
 */
async function expectFullDrawing(image: Locator, where: string) {
  await image.scrollIntoViewIfNeeded();
  await expect(image).toHaveJSProperty("complete", true);
  await image.evaluate((element: HTMLImageElement) => element.decode());
  const screenshot = (await image.screenshot()).toString("base64");
  const result = await image.evaluate(async (element: HTMLImageElement, png) => {
    const load = async (src: string) => {
      const picture = new Image();
      picture.src = src;
      await picture.decode();
      return picture;
    };
    const seenImage = await load(`data:image/png;base64,${png}`);
    const width = seenImage.naturalWidth;
    const height = seenImage.naturalHeight;
    const pixels = (source: HTMLImageElement) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d")!;
      context.drawImage(source, 0, 0, width, height);
      return context.getImageData(0, 0, width, height).data;
    };
    const seen = pixels(seenImage);
    const reference = pixels(await load(element.currentSrc));
    const svg = new DOMParser().parseFromString(await (await fetch(element.currentSrc)).text(), "image/svg+xml");
    const fill = svg.querySelector("rect")?.getAttribute("fill") ?? "";
    const background = [1, 3, 5].map((start) => parseInt(fill.slice(start, start + 2), 16));
    const distance = (data: Uint8ClampedArray, index: number, rgb: number[]) =>
      Math.hypot(data[index] - rgb[0], data[index + 1] - rgb[1], data[index + 2] - rgb[2]);
    const rgbAt = (data: Uint8ClampedArray, index: number) => [data[index], data[index + 1], data[index + 2]];

    // Animal pixels: far from the background in the reference, and in an area of one color (3×3).
    let animal = 0;
    let wrong = 0;
    let firstWrong = "";
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const index = (y * width + x) * 4;
        const color = rgbAt(reference, index);
        if (distance(reference, index, background) <= 100) continue;
        let flat = true;
        for (let dy = -1; dy <= 1 && flat; dy++) {
          for (let dx = -1; dx <= 1 && flat; dx++) {
            if (distance(reference, ((y + dy) * width + x + dx) * 4, color) > 1) flat = false;
          }
        }
        if (!flat) continue;
        animal++;
        if (distance(seen, index, color) >= 48) {
          wrong++;
          firstWrong ||= `(${x}, ${y}) shows ${rgbAt(seen, index)} for ${color}`;
        }
      }
    }

    // The ring: 2 px inside each edge, without the round corners.
    const radius = Math.ceil(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0) + 2;
    let ring = 0;
    let firstRing = "";
    const checkRing = (x: number, y: number) => {
      const index = (y * width + x) * 4;
      if (distance(seen, index, background) < 48) return;
      ring++;
      firstRing ||= `(${x}, ${y}) shows ${rgbAt(seen, index)}`;
    };
    for (let x = radius; x < width - radius; x++) {
      checkRing(x, 2);
      checkRing(x, height - 3);
    }
    for (let y = radius; y < height - radius; y++) {
      checkRing(2, y);
      checkRing(width - 3, y);
    }
    return { size: `${width}x${height}`, animal, wrong, firstWrong, ring, firstRing };
  }, screenshot);
  expect(result.animal, `${where}: the reference has animal pixels`).toBeGreaterThan(200);
  // A soft check, so that the report names each image that is cut.
  expect.soft(result, `${where}: the image shows the full drawing`).toMatchObject({ wrong: 0, ring: 0 });
}

async function expectDemoMark(container: Locator) {
  const mark = container.locator(".demo-label");
  await expect(mark).toBeVisible();
  await expect(mark).toHaveText("Demo");
}

/** The browse page: each of the 8 cards (cats, dogs and rabbits) shows the full drawing and the Demo mark. */
async function checkBrowse(page: Page, locale: string, where: string) {
  const cards = page.locator(".browse-list > li");
  await expect(cards).toHaveCount(8);
  const species = new Set<string>();
  for (const [index, card] of (await cards.all()).entries()) {
    const image = card.locator("img.browse-image");
    const src = (await image.getAttribute("src")) ?? "";
    species.add(path.basename(src, ".svg"));
    await expectFullDrawing(image, `${where} /${locale} card ${index + 1} (${src})`);
    await expectDemoMark(card);
  }
  expect([...species].sort()).toEqual(["cat", "dog", "rabbit"]);
}

for (const width of widths) {
  for (const locale of locales) {
    for (const mode of modes) {
      const where = `${width} CSS px, ${locale}, ${mode.name}`;

      test(`K2: the browse cards and the campaign pages show the full drawing at ${where}`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}`);
        await checkBrowse(page, locale, where);
        const shot = mode.name === "standard" && locale === "en" ? `k2-${width}` : "";
        if (shot) await proof(page, shot, page.locator(".browse-list"));
        if (locale === "ms" && mode.name === "high contrast") await proof(page, `k2-ms-high-contrast-${width}`, page.locator(".browse-list"));
        if (locale === "en" && mode.name === "large text") await proof(page, `k2-large-text-${width}`, page.locator(".browse-list"));

        for (const [animal, id] of Object.entries(campaigns)) {
          await page.goto(`/${locale}/campaigns/${id}`);
          const image = page.locator("main img.campaign-image");
          await expect(image).toHaveCount(1);
          expect(await image.getAttribute("src")).toBe(`/demo/${animal}.svg`);
          await expectFullDrawing(image, `${where} /${locale}/campaigns/${id}`);
          await expectDemoMark(page.locator("main"));
          if (shot) await proof(page, `k2-campaign-${animal}-${width}`, page.locator("main h1"));
        }
      });
    }

    for (const mode of [modes[0], modes[3]]) {
      const where = `${width} CSS px, ${locale}, ${mode.name}`;

      test(`K2 edge case: a long campaign title on each browse card keeps the full drawing at ${where}`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${locale}`);
        const links = page.locator(".browse-list .browse-link");
        await expect(links).toHaveCount(8);
        await links.evaluateAll((elements, title) => {
          for (const element of elements) element.textContent = title;
        }, longTitle);
        await expect(links.first()).toHaveText(longTitle);
        await checkBrowse(page, locale, `${where}, long title`);
        if (locale === "en" && mode.name === "standard") await proof(page, `k2-long-title-${width}`, page.locator(".browse-list"));
      });
    }
  }
}
