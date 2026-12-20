/**
 * In the page: data-pk-mask on each field that shows API data. The port must put the same names on the same
 * fields, in the same order (README).
 */
export function mark() {
  const set = (e, name) => e?.setAttribute("data-pk-mask", name);
  const spans = [...document.querySelectorAll("span")];
  set(spans.find((s) => /open campaigns/i.test(s.textContent)), "hero-campaigns");
  set(spans.find((s) => /shelters ·/i.test(s.textContent)), "hero-shelters");
  set([...document.querySelectorAll("#story div")].find((d) => d.style.textAlign === "right"), "featured-amount");
  for (const card of document.querySelectorAll("#discover article")) {
    const [photo, body] = card.children;
    const [meta, title, summary, bottom] = body.children;
    set(photo, "card-photo");
    set(meta, "card-meta");
    set(title, "card-title");
    set(summary, "card-summary");
    set(bottom.children[0], "card-amount");
    set(bottom.children[1], "card-bar");
  }
  set([...document.querySelectorAll("#discover a")].find((a) => /see all/i.test(a.textContent)), "see-all");
}
