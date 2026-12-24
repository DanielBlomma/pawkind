type Attrs = Record<string, string>;
const fact = (id: string, more: Attrs): Attrs => ({ tag: "INPUT", autocomplete: "off", id, class: "pk-input", type: "text", ...more });
const hint = { "aria-describedby": "ID-hint" };
const area = (id: string, rows: string, describedby: string): Attrs =>
  ({ tag: "TEXTAREA", id, class: `pk-input ${id === "nc-text" ? "update" : "draft"}-text`, rows, maxlength: "1000", "aria-describedby": describedby });
const part = (name: string) => area(`nc-${name}`, name === "story" ? "6" : "3", `nc-${name}-sources nc-${name}-hint`);

/** The text fields of each form on the base (e353685e), without spellcheck, lang and value. ID: a React id. */
export const before = {
  facts: [
    fact("nc-animalName", { maxlength: "100" }),
    fact("nc-age", { maxlength: "50", ...hint }),
    fact("nc-careNeed", { maxlength: "300", ...hint }),
    fact("nc-target", { inputmode: "decimal", class: "pk-input new-campaign-target", ...hint }),
  ],
  draft: ["title", "story", "need"].map(part),
  update: [area("nc-text", "6", "nc-text-hint")],
};
