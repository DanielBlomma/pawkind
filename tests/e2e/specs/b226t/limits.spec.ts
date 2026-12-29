import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { fileForm, limit, MB, sendChunks } from "./send";

const path = "/api/species/suggestion";
const cat = readFileSync(new URL("../../../../ml/species-gate/test/cat.jpg", import.meta.url));

/** A correct small photo in chunks. Only the API gives this answer. */
async function expectNormalPhoto() {
  const { headers, head, tail } = fileForm();
  const all = Buffer.concat([head, cat]);
  const answer = await sendChunks(path, all.length + tail.length, { headers, head: all, tail });
  expect(answer.status).toBe(200);
  expect(JSON.parse(answer.text)).toHaveProperty("suggestion");
}

// B-226 criterion 1: the exact limit of a body in chunks. Two different texts show who refuses it: the API or the web app.
test("6 MB in chunks goes to the API, and one byte more does not", async () => {
  const refused = async (size: number) => {
    const { status, text } = await sendChunks(path, size, fileForm());
    return [status, JSON.parse(text).detail];
  };
  expect(await refused(limit)).toEqual([413, "File too large: the maximum is 5 MB"]);
  expect(await refused(limit + 1)).toEqual([413, "Too large"]);
  await expectNormalPhoto();
});

test("a large body in chunks from another origin gives 403", async () => {
  const answer = await sendChunks(path, 60 * MB, { headers: { origin: "https://attacker.example" } });
  expect(answer).toEqual({ status: 403, text: '{"detail":"Wrong origin"}' });
});

test("clients that stop in the middle do not stop the web app", async () => {
  const stopped = Array.from({ length: 10 }, () => sendChunks(path, 60 * MB, { stopAt: 4 * MB }));
  for (const { status } of await Promise.allSettled(stopped)) expect(status).toBe("rejected");
  await expectNormalPhoto();
});
