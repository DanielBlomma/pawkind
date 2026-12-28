import { expect } from "@playwright/test";

import type { File } from "../b156/steps";
import { addresses } from "./addresses";
import { apiURL, baseURL, read, upload } from "./web";

export type Users = { visitor: string; donor: string; other: string; member: string; moderator: string };

/** Only the member and the moderator get the file. No other answer has its bytes. */
export async function expectAccess(users: Users, path: string, id: string, file: File) {
  for (const [address, expected] of Object.entries(addresses(path, id))) {
    const got: Record<string, number> = {};
    for (const [user, cookie] of Object.entries(users)) {
      const { status, bytes } = await read(address, cookie);
      got[user] = status;
      expect(bytes.equals(file.buffer), `${user} ${address}`).toBe(status === 200);
      expect(status === 200 || !bytes.includes("%PDF"), `${user} ${address}`).toBe(true);
    }
    expect(got, address).toEqual(expected);
  }
}

/** A stranger cannot put a file into the draft, and cannot ask if it has one. */
export async function expectNoUpload({ visitor, donor, other }: Users, path: string, file: File) {
  for (const address of [`${apiURL}${path}`, `${baseURL}/api${path}`]) {
    for (const [cookie, status] of [[visitor, 401], [donor, 403], [other, 403]] as const) {
      expect((await upload(address, cookie, file))[0], address).toBe(status);
      expect((await read(`${address}/status`, cookie)).status, address).toBe(status);
    }
  }
}
