import type { Page } from "@playwright/test";

/** Records each mouse, pointer and wheel event in the tab. A click from the keyboard has detail 0 and no pointer type. */
export async function recordMouse(page: Page) {
  await page.addInitScript(() => {
    const record = (type: string) => {
      const list = JSON.parse(sessionStorage.getItem("b10-mouse") ?? "[]") as string[];
      sessionStorage.setItem("b10-mouse", JSON.stringify([...list, type]));
    };
    for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "dblclick", "wheel", "contextmenu"]) {
      window.addEventListener(type, () => record(type), true);
    }
    window.addEventListener("click", (event) => {
      if (event.detail > 0 || ("pointerType" in event && (event as PointerEvent).pointerType)) record("click");
    }, true);
  });
}
