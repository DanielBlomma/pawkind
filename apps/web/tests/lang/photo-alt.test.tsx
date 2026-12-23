import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { CampaignImage } from "../../components/CampaignImage";
import { messages, renderIn } from "../new-campaign/helpers";

afterEach(cleanup);
const luna = { name: "Luna", species: "cat" as const };

for (const locale of ["en", "ms"] as const) {
  test(`${locale}: a photo of the shelter and a demo drawing each have a true alt text`, () => {
    const t = messages[locale].Campaign;
    renderIn(locale, <CampaignImage animal={{ ...luna, image: "/api/campaigns/c1/photos/p1" }} />);
    expect(screen.getByRole("img").getAttribute("alt")).toBe(t.photoAlt.replace("{animal}", "Luna"));
    cleanup();
    renderIn(locale, <CampaignImage animal={{ ...luna, image: "/demo/cat.svg" }} />);
    expect(screen.getByRole("img").getAttribute("alt")).toMatch(locale === "en" ? /demo drawing of a cat/ : /Lukisan demo/);
  });
}
