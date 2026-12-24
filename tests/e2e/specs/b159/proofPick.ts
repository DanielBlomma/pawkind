type Item = { tag: string; text: string | null; attr?: string | null };
type Group<I> = { id: string; items: I[] };
type Saved = { age: string; care: string };

/** Only the labels (DT) or only the values (DD) of each group, without the own lang attribute. */
export function only<I extends Item>(groups: Group<I>[], tag?: "DT" | "DD") {
  const pick = ({ attr: _attr, ...rest }: I) => rest;
  return groups.map(({ id, items }) => ({ id, items: items.filter((item) => !tag || item.tag === tag).map(pick) }));
}

const isSaved = ({ tag, text }: Item, facts: Saved) => tag === "DD" && !!text && (text === facts.age || text === facts.care);

/** The own lang attribute of each shown copy of the saved age and care need. */
export function savedAttrs<I extends Item>(groups: Group<I>[], facts: Saved) {
  return groups.flatMap(({ items }) => items).filter((item) => isSaved(item, facts)).map(({ attr }) => attr);
}

/** Each label or value with an own lang that is not the page language. With facts, the saved copies do not count. */
export function wrongAttrs<I extends Item>(groups: Group<I>[], page: string, facts?: Saved) {
  const items = groups.flatMap(({ items }) => items).filter((item) => !facts || !isSaved(item, facts));
  return items.filter(({ attr }) => attr && attr !== page).map(({ tag, text, attr }) => ({ tag, text, attr }));
}
