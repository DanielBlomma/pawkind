import type { Facts, Link, Posts } from "./expected";

/** B-139 tester: the warm template texts, for the control reply of the model stub (3 valid ids "warm"). */
export const warm = (f: Facts, link: Link): Posts => ({
  en: [
    `Meet ${f.name}, ${f.en}.\nWith your help we can pay for: ${f.care}\nEvery gift counts towards ${f.target}.\n${link("en", "facebook")}`,
    `This is ${f.name}, ${f.en}.\nHelp us pay for: ${f.care}\nTarget: ${f.target}\n${link("en", "instagram")}\n#PawKind #RescueAnimals`,
    `Say hi to ${f.name}, ${f.en}!\nHelp with: ${f.care}\n${link("en", "tiktok")}\n#PawKind`,
  ],
  ms: [
    `Kenali ${f.name}, seekor ${f.ms}.\nDengan bantuan anda, kami boleh membayar untuk: ${f.care}\nSetiap derma membantu ke arah ${f.target}.\n${link("ms", "facebook")}`,
    `Ini ${f.name}, seekor ${f.ms}.\nBantu kami membayar untuk: ${f.care}\nSasaran: ${f.target}\n${link("ms", "instagram")}\n#PawKind #SelamatkanHaiwan`,
    `Kenali ${f.name}, seekor ${f.ms}!\nBantu untuk: ${f.care}\n${link("ms", "tiktok")}\n#PawKind`,
  ],
});
