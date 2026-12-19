const both = { en: "Luna is a cat. Age: 3 years.", ms: "Luna ialah seekor kucing. Umur: 3 years." };

/** The title, story and need of the template draft and of the AI draft ("warm") for the facts of Luna. */
export const drafts = {
  en: {
    template: ["Help Luna: Eye surgery", both.en, "The funding target is RM 1,500. The money pays for: Eye surgery"],
    ai: ["Luna needs your help: Eye surgery", "Meet Luna, a cat. Age: 3 years.", "With RM 1,500, we can pay for: Eye surgery"],
  },
  ms: {
    template: ["Bantu Luna: Eye surgery", both.ms, "Sasaran dana ialah RM 1,500. Wang ini membayar untuk: Eye surgery"],
    ai: ["Luna perlukan bantuan anda: Eye surgery", "Kenali Luna, seekor kucing. Umur: 3 years.", "Dengan RM 1,500, kami boleh membayar untuk: Eye surgery"],
  },
};
