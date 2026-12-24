/** A change of the test page only: label is the Demo label above the hero card, html is another demo photo with its label. */
type Change = (label: HTMLElement, html: string) => void;

/** A visible label of another photo, with that photo, as on a Discover card. */
export const otherPhoto = (src: string) =>
  `<div class="card-photo"><img src="${src}" alt="" width="160" height="90"><div class="card-labels"><p class="demo-label">Demo</p></div></div>`;

/** B-131 K2: each change leaves the campaign photo without its own visible Demo label. */
export const cases: Record<string, Change> = {
  "the label is removed": (label) => label.remove(),
  "the label has display none": (label) => (label.style.display = "none"),
  "the label has visibility hidden": (label) => (label.style.visibility = "hidden"),
  "the label has opacity 0": (label) => (label.style.opacity = "0"),
  "the label has no text": (label) => (label.textContent = ""),
  "the label has another text": (label) => (label.textContent = "Verified need"),
  "a parent cuts the label": (label) => {
    // The label stays directly before the card, with a height, but above the top of the wrapper that cuts it.
    const card = label.nextElementSibling as HTMLElement;
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position: relative; overflow: hidden";
    card.before(wrapper);
    wrapper.append(label, card);
    label.style.cssText = "position: absolute; bottom: 100%; margin: 0";
  },
  "only another photo in the hero card has a label": (label, html) => {
    label.nextElementSibling?.insertAdjacentHTML("beforeend", html);
    label.remove();
  },
  "only another photo after the hero card has a label": (label, html) => {
    label.nextElementSibling?.insertAdjacentHTML("afterend", html);
    label.remove();
  },
};
