import type { Page } from "@playwright/test";

type Photo = { type: string; width: number; height: number; transparent?: boolean };
type Campaign = { name?: string; raised?: number; target?: number; image?: string };

/** The answer of the public campaign route for the id "test", with this data. */
export function stubCampaign(page: Page, { name = "Help Milo", raised = 120, target = 400, image = "/test-photo" }: Campaign) {
  const campaign = { id: "test", name: { en: name, ms: name }, raised, target };
  return page.route("**/api/campaigns/test", (route) => route.fulfill({ json: { campaign, animal: { image } } }));
}

/** A photo at /test-photo: blue (or transparent), with a red circle in the middle. Its diameter is half the short side. */
export async function stubPhoto(page: Page, photo: Photo) {
  const base64 = await page.evaluate(({ type, width, height, transparent }) => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [width, height];
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#0000ff";
    if (!transparent) context.fillRect(0, 0, width, height);
    context.fillStyle = "#ff0000";
    context.arc(width / 2, height / 2, Math.min(width, height) / 4, 0, 7);
    context.fill();
    return canvas.toDataURL(type).split(",")[1];
  }, photo);
  const body = Buffer.from(base64, "base64");
  await page.route("**/test-photo", (route) => route.fulfill({ contentType: photo.type, body }));
}
