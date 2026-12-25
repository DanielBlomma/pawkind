import { execFileSync } from "node:child_process";

const apiDir = new URL("../../../../services/api", import.meta.url).pathname;
const script = new URL("./photos.py", import.meta.url).pathname;

/** B-174: deletes the photo rows of the uploaded files and adds the seed shelter photos again (photos.py). */
export function deleteUploadedPhotos() {
  const env = { ...process.env, PYTHONPATH: apiDir };
  execFileSync("uv", ["run", "python", script], { cwd: apiDir, env, stdio: "pipe" });
}
