import type { Page } from "@playwright/test";

/** Each element (also ::before and ::after) with an animation or a transition, and the running animations. */
export function motionOnPage(page: Page) {
  return page.evaluate(() => {
    const moving: string[] = [];
    for (const element of document.querySelectorAll("*")) {
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        const durations = style.transitionDuration.split(",").map((value) => parseFloat(value));
        if (style.animationName !== "none" || durations.some((value) => value > 0)) {
          moving.push(`${element.tagName}${pseudo ?? ""} ${style.animationName} ${style.transitionDuration}`);
        }
      }
    }
    return {
      moving,
      animations: document.getAnimations().length,
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
    };
  });
}

/** Adds an element with an animation and a transition, and gives their state. */
export function testAnimation(page: Page) {
  return page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent =
      "@keyframes b6-spin{to{transform:rotate(1turn)}}#b6-motion{animation:b6-spin 1s infinite;transition:opacity 1s}";
    const element = document.createElement("div");
    element.id = "b6-motion";
    document.head.append(style);
    document.body.append(element);
    const computed = getComputedStyle(element);
    const result = {
      animation: computed.animationName,
      transition: computed.transitionDuration,
      running: element.getAnimations().length,
    };
    element.remove();
    style.remove();
    return result;
  });
}
