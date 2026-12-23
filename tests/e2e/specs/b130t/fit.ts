// B-130 K3, in the browser (all code in one function): each word on one line, inside the page and inside the
// client area of each clipping box (the heading and its parents), and no horizontal overflow.
export function fitFaults(element: Element) {
  const faults: string[] = [];
  const page = document.documentElement.clientWidth;
  const clips: Element[] = [];
  for (let parent: Element | null = element; parent && parent !== document.documentElement; ) {
    clips.push(parent);
    parent = parent.parentElement;
  }
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of (node.textContent ?? "").matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const word = range.getBoundingClientRect();
      if (range.getClientRects().length !== 1) faults.push(`"${match[0]}" breaks over lines`);
      if (word.left < 0 || word.right > page + 0.5) faults.push(`"${match[0]}" is outside the page`);
      for (const clip of clips) {
        const style = getComputedStyle(clip);
        const box = clip.getBoundingClientRect();
        const left = box.left + clip.clientLeft;
        const top = box.top + clip.clientTop;
        const outX = word.left < left - 0.5 || word.right > left + clip.clientWidth + 0.5;
        const outY = word.top < top - 0.5 || word.bottom > top + clip.clientHeight + 0.5;
        if (style.overflowX !== "visible" && outX) faults.push(`"${match[0]}" is cut by ${clip.tagName} (x)`);
        if (style.overflowY !== "visible" && outY) faults.push(`"${match[0]}" is cut by ${clip.tagName} (y)`);
      }
    }
  }
  if (element.scrollWidth > element.clientWidth) faults.push("the heading overflows");
  if (document.documentElement.scrollWidth > page) faults.push("the page overflows");
  return faults;
}
