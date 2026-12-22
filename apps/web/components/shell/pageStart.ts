/**
 * Puts the user at the start of the page after a shell link (B-98, B-102 T5): the page goes to the top, and the
 * keyboard focus goes to the main landmark, so the next Tab goes into the page content. Next.js does not move the
 * focus after a client navigation, and the focus stayed on the link, outside the viewport.
 */
export function pageStart() {
  window.scrollTo({ top: 0, behavior: "instant" });
  document.getElementById("main-content")?.focus({ preventScroll: true });
}
