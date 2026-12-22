import { cleanup } from "@testing-library/react";
import decodeQR from "qr/decode.js";
import { afterEach, expect, test } from "vitest";

import { DuitNowPanel } from "../../components/DuitNowPanel";
import { campaigns } from "../../lib/campaigns";
import { renderIn } from "../helpers/renderIn";
import { pictureOf, square } from "./qrPicture";

afterEach(cleanup);

const long = "a-long-campaign-id-of-a-shelter-with-many-words-in-it-2026";

test.each([...campaigns.map((c) => ["en", c.id]), ["ms", "milo-vaccines"], ["en", long]])("in %s, the QR code of %s reads back as only the demo text and the reference", (locale, id) => {
  renderIn(locale as "en" | "ms", <DuitNowPanel campaignId={id} campaign="Vaccines for Milo" amount={20} />);
  const svg = document.querySelector<SVGSVGElement>("svg.donate-qr-code")!;
  // The path has only module squares, so the picture shows all of it.
  expect(svg.querySelector("path")!.getAttribute("d")!.replace(square, "")).toBe("");
  expect(decodeQR(pictureOf(svg))).toBe(`PawKind demo - not a payment. Ref: PAWKIND-${id}`);
});

test("the QR code of Milo reads back as exactly the fixed demo text", () => {
  renderIn("en", <DuitNowPanel campaignId="milo-vaccines" campaign="Vaccines for Milo" amount={20} />);
  const text = decodeQR(pictureOf(document.querySelector<SVGSVGElement>("svg.donate-qr-code")!));
  expect(text).toBe("PawKind demo - not a payment. Ref: PAWKIND-milo-vaccines");
});
