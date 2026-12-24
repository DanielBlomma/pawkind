/** The approved tips of docs/photo-tips.md ("The new tips"), in the order light, face, still. */
export const approved = {
  en: [
    "Use daylight, with the light behind you. Turn off the flash.",
    "Go close, at the eye level of the animal, with no cage bars in front. Show all of its face.",
    "Wait until the animal is calm. Hold the phone still, so the photo is sharp.",
  ],
  ms: [
    "Gunakan cahaya siang, dengan cahaya di belakang anda. Matikan denyar.",
    "Dekati haiwan pada paras matanya, tanpa jeriji sangkar di hadapan. Tunjukkan seluruh mukanya.",
    "Tunggu sehingga haiwan tenang. Pegang telefon dengan stabil, supaya foto tidak kabur.",
  ],
};

/** The first word of each tip: the action that the shelter must do. */
export const verbs = { en: ["Use", "Go", "Wait"], ms: ["Gunakan", "Dekati", "Tunggu"] };

/** Three photos of the table, and the words of the tip that fixes the fault of each photo. */
export const photos = [
  { file: "p4-blur.jpg", species: "dog", fix: { en: "Hold the phone still", ms: "Pegang telefon dengan stabil" } },
  { file: "p5-cage.jpg", species: "dog", fix: { en: "no cage bars in front", ms: "tanpa jeriji sangkar" } },
  { file: "p7-dark.jpg", species: "cat", fix: { en: "Turn off the flash", ms: "Matikan denyar" } },
] as const;
