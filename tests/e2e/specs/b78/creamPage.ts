/** In the browser, on a page with the cream look (the Page of the design system): its look values (B-78 T3). */
export function pageLook() {
  const main = document.querySelector("main")!;
  const page = document.querySelector("main > .pk-page");
  const all = (selector: string) =>
    [...main.querySelectorAll(selector)].filter((element) => element.checkVisibility()).map((element) => getComputedStyle(element));
  const pill = (style: CSSStyleDeclaration) => ({
    radius: style.borderTopLeftRadius,
    border: style.borderTopWidth,
    padding: `${style.paddingTop} ${style.paddingRight}`,
    weight: style.fontWeight,
    background: style.backgroundColor,
    color: style.color,
    borderColour: style.borderTopColor,
  });
  return {
    surface: page ? getComputedStyle(page).backgroundColor : "no .pk-page",
    fullWidth: page?.getBoundingClientRect().width === document.documentElement.clientWidth,
    cards: all(".pk-card").map((card) => ({
      radius: card.borderTopLeftRadius,
      background: card.backgroundColor,
      shadow: card.boxShadow,
    })),
    primary: all(".pk-button--primary").map(pill),
    secondary: all(".pk-button--secondary").map(pill),
    fields: all(".pk-input, .pk-select, .pk-choice input").map((field) => ({ border: field.borderTopWidth, colour: field.borderTopColor })),
  };
}
