import { cleanup } from "@testing-library/react";
import decodeQR from "qr/decode.js";
import { afterEach, expect, test } from "vitest";

import { DuitNowPanel } from "../../components/DuitNowPanel";
import { renderIn } from "../helpers/renderIn";

afterEach(cleanup);

const square = /M(\d+) (\d+)h1v1h-1z/g;
const scale = 4;

/** Paints one module as a black square of scale x scale pixels in an RGB picture (3 bytes for each pixel, no alpha). */
function paint(data: Uint8Array, width: number, left: number, top: number) {
  for (let y = top; y < top + scale; y++) data.fill(0, (y * width + left) * 3, (y * width + left + scale) * 3);
}

/** The picture of the rendered svg: white, with a black square for each square of its path. */
function pictureOf(svg: SVGSVGElement) {
  const width = Number(svg.getAttribute("viewBox")!.split(" ")[2]) * scale;
  const data = new Uint8Array(width * width * 3).fill(255);
  for (const [, x, y] of svg.querySelector("path")!.getAttribute("d")!.matchAll(square)) {
    paint(data, width, Number(x) * scale, Number(y) * scale);
  }
  return { width, height: width, data };
}

test.each(["en", "ms"] as const)("in %s, the QR code that the page shows contains only the demo text and the reference", (locale) => {
  renderIn(locale, <DuitNowPanel campaignId="milo-vaccines" campaign="Vaccines for Milo" amount={20} />);
  const svg = document.querySelector<SVGSVGElement>("svg.donate-qr-code")!;
  // The path has only module squares, so the picture shows all of it.
  expect(svg.querySelector("path")!.getAttribute("d")!.replace(square, "")).toBe("");
  expect(decodeQR(pictureOf(svg))).toBe("PawKind demo - not a payment. Ref: PAWKIND-milo-vaccines");
});
