/**
 * B-139 tester: the post texts that the Share kit must show, written here from the templates of the plan, not read from
 * the code. f: the approved facts; link: the campaign link with the source tag of the network.
 */
export type Facts = { name: string; en: string; ms: string; care: string; target: string };
export type Link = (locale: "en" | "ms", network: string) => string;
export type Posts = { en: string[]; ms: string[] };

export const standard = (f: Facts, link: Link): Posts => ({
  en: [
    `Help ${f.name}, ${f.en}.\nThe money pays for: ${f.care}\nOur target is ${f.target}.\nDonate here: ${link("en", "facebook")}`,
    `Help ${f.name}, ${f.en}.\nFor: ${f.care}\nTarget: ${f.target}\nDonate: ${link("en", "instagram")}\n#PawKind`,
    `Help ${f.name}: ${f.care}\nTarget: ${f.target}\n${link("en", "tiktok")}\n#PawKind`,
  ],
  ms: [
    `Bantu ${f.name}, seekor ${f.ms}.\nWang ini membayar untuk: ${f.care}\nSasaran kami ialah ${f.target}.\nDerma di sini: ${link("ms", "facebook")}`,
    `Bantu ${f.name}, seekor ${f.ms}.\nUntuk: ${f.care}\nSasaran: ${f.target}\nDerma: ${link("ms", "instagram")}\n#PawKind`,
    `Bantu ${f.name}: ${f.care}\nSasaran: ${f.target}\n${link("ms", "tiktok")}\n#PawKind`,
  ],
});

/** The seed campaign milo-vaccines of the demo shelter (services/api/app/seed/demo_fixtures.json): its language is en. */
export const milo: Facts = { name: "Milo", en: "a cat", ms: "kucing", care: "Pays for Milo's first two vaccines and a health check.", target: "RM 500" };
