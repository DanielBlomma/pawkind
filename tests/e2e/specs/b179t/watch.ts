export type Names = { busy: string; preview: string; next: string };
/** start and end in milliseconds, the frames with the busy text, and what the first ready frame shows. */
type Clock = { start: number; end: number; busyFrames: number; shows: string; next: boolean };

declare global {
  interface Window {
    clock: Clock;
  }
}

/** Runs in the page: from the photo select to the first frame with the decoded photo and the tips, or with the note. */
export function watch(names: Names) {
  const clock: Clock = { start: 0, end: 0, busyFrames: 0, shows: "", next: false };
  window.clock = clock;
  const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(`main ${selector}`)];
  function seen(element?: Element) {
    const { width, height } = element?.getBoundingClientRect() ?? { width: 0, height: 0 };
    return width > 0 && height > 0 && element!.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  }
  function shows() {
    if (seen(all("p").find((p) => p.textContent === names.busy))) return "busy";
    const image = all<HTMLImageElement>("img").find((img) => img.alt === names.preview);
    const tips = all(".photo-tips li");
    if (image?.complete && image.naturalWidth > 0 && tips.length === 3 && [image, ...tips].every(seen)) return "tips";
    return seen(all("#nc-photo-error")[0]) ? "note" : "";
  }
  function available(button: HTMLElement) {
    const off = button.matches(":disabled") || button.closest('[aria-disabled="true"]');
    return button.textContent === names.next && seen(button) && !off;
  }
  function frame() {
    clock.shows = shows();
    if (clock.shows === "busy") clock.busyFrames += 1;
    if (clock.shows === "" || clock.shows === "busy") return requestAnimationFrame(frame);
    clock.next = all('form button[type="submit"]').some(available);
    clock.end = performance.now();
  }
  function start() {
    clock.start = performance.now();
    requestAnimationFrame(frame);
  }
  document.addEventListener("change", start, { capture: true, once: true });
}
