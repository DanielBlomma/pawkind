import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = new URL("../../../../../", import.meta.url).pathname;

/** The sh block of section 5 of the moderator guide, as the facilitator reads it. */
export function guideStep() {
  const guide = readFileSync(path.join(root, "docs/usability/moderator-guide.md"), "utf8");
  const section = guide.split("\n## 5. Reset the demo data\n")[1]?.split("\n## ")[0] ?? "";
  const block = /```sh\n([\s\S]*?)```/.exec(section);
  if (!block) throw new Error("Section 5 of the moderator guide has no sh block");
  return block[1].replace(/^ {3}/gm, "");
}

/**
 * Runs the step with bash, exactly as the guide writes it, in a folder like the repo root: a .env with
 * DATABASE_URL, the package.json and the services folder. DATABASE_URL comes only from the .env.
 */
export function runStep() {
  const dir = mkdtempSync(path.join(tmpdir(), "b61t-"));
  writeFileSync(path.join(dir, ".env"), `DATABASE_URL=${process.env.DATABASE_URL}\n`);
  for (const name of ["package.json", "services"]) symlinkSync(path.join(root, name), path.join(dir, name));
  const env = { ...process.env, DATABASE_URL: "" };
  return execFileSync("bash", ["-e", "-c", guideStep()], { cwd: dir, env, stdio: "pipe" }).toString();
}
