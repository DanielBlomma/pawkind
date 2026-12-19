import { execFileSync } from "node:child_process";

const apiDir = new URL("../../../../services/api", import.meta.url).pathname;
const script = new URL("./records.py", import.meta.url).pathname;

/** Runs records.py with the app of the API and the input as JSON on stdin. It gives the output. */
function run(command: "plant" | "model" | "updates" | "drop", input: object) {
  const env = { ...process.env, PYTHONPATH: apiDir };
  const options = { cwd: apiDir, env, input: JSON.stringify(input), encoding: "utf8" } as const;
  return execFileSync("uv", ["run", "python", script, command], options);
}

/** Puts the secret and the private text in the job data, the job error and a report note of the campaign. */
export const plant = (slug: string, secret: string, privateText: string, model: string) =>
  void run("plant", { slug, secret, private: privateText, model });

/** The AI draft job of the campaign is a finished model draft with this model name. */
export const setModel = (slug: string, model: string) => void run("model", { slug, model });

/** The number of progress updates in the database with this text (en or ms). */
export const updatesWith = (text: string) => Number(run("updates", { text }));

/** Deletes the campaign and each record that belongs to it. */
export const drop = (slug: string) => void run("drop", { slug });
