import { execFileSync } from "node:child_process";

const root = new URL("../../../../", import.meta.url).pathname;
// The reader of the script check gives the fields of each scene, so this test uses the same scenes as the recording.
const read = `
import json, sys
from pathlib import Path
sys.path.insert(0, "tests/docs")
from check_demo_video import parse, read_scenes
print(json.dumps([vars(s) for s in read_scenes(parse(Path("docs/demo-video-script.md")))]))
`;
type Scene = { number: string; time: [number, number]; page: string; spoken: string };

const scenes: Scene[] = JSON.parse(
  execFileSync("uv", ["run", "--locked", "--project", "ml", "python", "-c", read], { cwd: root, stdio: "pipe" }).toString(),
);

/** The scene of docs/demo-video-script.md with this number. */
export function sceneOf(number: number) {
  const scene = scenes.find((item) => item.number === String(number));
  if (!scene) throw new Error(`the script has no scene ${number}`);
  return scene;
}
