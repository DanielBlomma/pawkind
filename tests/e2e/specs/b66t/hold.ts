import { mkdirSync, writeFileSync } from "node:fs";

/** Lets the stub give the reply for a Stubhold title. */
export function release(title: string) {
  const dir = `/tmp/pawkind-e2e-${process.env.E2E_PORT_BASE ?? "11000"}-hold`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${title}`, "");
}
