type Item = { tag: string; text: string | null; attr?: string | null };
type Group<I> = { id: string; items: I[] };

/** Only the labels (DT) or only the values (DD) of each group, without the own lang attribute. */
export function only<I extends Item>(groups: Group<I>[], tag?: "DT" | "DD") {
  const pick = ({ attr: _attr, ...rest }: I) => rest;
  return groups.map(({ id, items }) => ({ id, items: items.filter((item) => !tag || item.tag === tag).map(pick) }));
}

/** The own lang attribute of each shown copy of the saved age and care need. */
export function savedAttrs<I extends Item>(groups: Group<I>[], facts: { age: string; care: string }) {
  const copies = groups.flatMap(({ items }) => items).filter(({ tag, text }) => tag === "DD" && text);
  return copies.filter(({ text }) => text === facts.age || text === facts.care).map(({ attr }) => attr);
}
