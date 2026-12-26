import { expect, type Locator, type Page } from "@playwright/test";

/** The URL and the real size of the picture that the element draws: a CSS image (the hero) or an img (a person). */
async function picture(element: Locator) {
  await element.scrollIntoViewIfNeeded();
  await expect(element).toBeInViewport();
  return element.evaluate(async (el) => {
    const url = el instanceof HTMLImageElement ? el.src : getComputedStyle(el).backgroundImage.slice(5, -2);
    const image = new Image();
    image.src = url;
    await image.decode();
    const box = el.getBoundingClientRect();
    const seen = el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 0 && box.height > 0;
    return { path: new URL(url, location.href).pathname, size: [image.naturalWidth, image.naturalHeight], seen };
  });
}

/** The two photos that the member sees: the shelter photo and the photo of the only team person. */
export async function shownPhotos(page: Page) {
  const person = page.locator(".team-card--edit .team-photo img");
  await expect(person).toBeVisible();
  const photos = [await picture(page.locator(".shelter-hero-photo")), await picture(person)];
  expect(photos.map((photo) => photo.seen)).toEqual([true, true]);
  return photos.map(({ path, size }) => ({ path, size }));
}
