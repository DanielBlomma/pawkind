/** For the cut case: the label has a height, stays directly before the hero card, and is fully above its wrapper. */
export const cutState = (label: Element) => {
  const box = label.getBoundingClientRect();
  const top = label.parentElement?.getBoundingClientRect().top ?? box.bottom;
  return { height: box.height >= 1, before: label.nextElementSibling?.matches(".pk-card") === true, cut: box.bottom <= top + 0.5 };
};
