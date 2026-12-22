import { expect, test } from "vitest";

import { photoSha256 } from "../../lib/photoHash";
import { photo } from "./helpers";

/** B-33: the hash of the photo file is the SHA-256 of its bytes, as `printf photo | sha256sum` gives it. */
test("the photo hash is the SHA-256 of the file in small hex letters", async () => {
  expect(await photoSha256(photo)).toBe("55c64d0fcd6f9d5f7c828093857e3fdfda68478bb4e9bd24d481ef391c7804e8");
});

test("a file that the browser cannot read gives no hash and no error", async () => {
  const broken = new File(["x"], "broken.jpg", { type: "image/jpeg" });
  broken.arrayBuffer = () => Promise.reject(new Error("Not readable"));
  expect(await photoSha256(broken)).toBeUndefined();
});
