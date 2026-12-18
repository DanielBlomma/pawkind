import type { Page } from "@playwright/test";

/** Adds an element with an animation and a transition, and gives their state. */
export async function testAnimation(page: Page) {
  return page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent =
      "@keyframes pk-test-spin{to{transform:rotate(1turn)}}#pk-test-motion{animation:pk-test-spin 1s infinite;transition:opacity 1s}";
    const element = document.createElement("div");
    element.id = "pk-test-motion";
    document.head.append(style);
    document.body.append(element);
    const computed = getComputedStyle(element);
    return {
      animation: computed.animationName,
      transition: computed.transitionDuration,
      running: element.getAnimations().length,
    };
  });
}
