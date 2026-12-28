export const other = { en: "ms", ms: "en" } as const;

/** The text of the shelter (the template of the API), or its translation, in one language. */
export const textIn = {
  en: (animal: string) => ({ name: `Help ${animal}: Eye surgery`, purpose: "The funding target is RM 300. The money pays for: Eye surgery" }),
  ms: (animal: string) => ({ name: `Bantu ${animal}: Pembedahan mata`, purpose: "Sasaran dana ialah RM 300. Wang ini membayar untuk: Pembedahan mata" }),
};
