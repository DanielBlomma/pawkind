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
  // The map (B-75): the count of the heading, the dot labels, the rows and the "Now showing" card.
  const heading = document.querySelector("#map h2");
  const count = document.createElement("span");
  heading.prepend(count);
  count.append(heading.childNodes[1]);
  set(count, "map-count");
  for (const dot of document.querySelectorAll("#map button[aria-label]")) set(dot.lastElementChild, "map-dot");
  for (const row of document.querySelectorAll("#map button:not([aria-label])")) {
    const [, text, campaigns] = row.children;
    set(text.children[0], "map-name");
    set(text.children[1], "map-place");
    set(campaigns, "map-campaigns");
  }
  const card = [...document.querySelectorAll("#map p")].find((p) => /now showing/i.test(p.textContent));
  set(card, "map-showing");
  set(card.nextElementSibling, "map-shelter");
  for (const entry of card.nextElementSibling.nextElementSibling.children) {
    const [head, bar, amount] = entry.children;
    set(head.children[0], "map-title");
    set(head.children[1], "map-percent");
    set(bar, "map-bar");
    set(amount, "map-amount");
  }
  // The template spans of a map field have no style, so one field is one text, as one string of the app.
  for (const field of document.querySelectorAll('#map [data-pk-mask^="map-"]')) {
    for (const span of field.querySelectorAll(".sc-interp")) span.replaceWith(...span.childNodes);
    field.normalize();
  }
}
