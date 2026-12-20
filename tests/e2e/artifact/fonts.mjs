import { writeFileSync } from "node:fs";
import { basename } from "node:path";

import { out } from "./out.mjs";

// Only these subsets: the Discover text is Latin (en and ms).
const subsets = new Set(["latin", "latin-ext"]);
const licences = ["outfit", "inter", "jetbrainsmono"];

/** Saves the woff2 files of the Google Fonts links, fonts/fonts.css and the OFL texts. */
export async function saveFonts(links, userAgent) {
  const faces = new Set();
  for (const link of links) {
    const css = await text(link, userAgent);
    for (const [, subset, face] of css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]*\})/g)) {
      if (subsets.has(subset)) faces.add(`/* ${subset} */\n${await local(face)}`);
    }
  }
  writeFileSync(out("fonts/fonts.css"), [...faces].join("\n") + "\n");
  for (const name of licences) {
    const url = `https://raw.githubusercontent.com/google/fonts/main/ofl/${name}/OFL.txt`;
    writeFileSync(out(`fonts/${name}-OFL.txt`), await text(url, userAgent));
  }
}

/** Saves the woff2 file of one @font-face and points the face to it. */
async function local(face) {
  const url = face.match(/url\(([^)]+)\)/)[1];
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  writeFileSync(out(`fonts/${basename(url)}`), Buffer.from(await res.arrayBuffer()));
  return face.replace(url, basename(url));
}

async function text(url, userAgent) {
  const res = await fetch(url, { headers: { "user-agent": userAgent } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}
