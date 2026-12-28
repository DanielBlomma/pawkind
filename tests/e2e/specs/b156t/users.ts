import { password, newEmail } from "../donate/b119/donor";
import { makeMember } from "../b19/accounts";
import { sql } from "../b28/db";
import { apiURL } from "./web";

/** A POST to the API that starts a session. Gives its Cookie header. */
export async function session(path: string, body: object) {
  const answer = await fetch(`${apiURL}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const cookie = answer.headers.getSetCookie().find((value) => value.startsWith("pawkind_session="));
  if (!answer.ok || !cookie) throw new Error(`${path} gave ${answer.status} and no session`);
  return cookie.split(";")[0];
}

/** The other shelter: an approved shelter of the seed data. */
export const otherShelter = "island-animal-rescue";

/** Does the work with the sessions of a new donor account and a new member of the other shelter, then removes both. */
export async function withStrangers(work: (cookies: { donor: string; other: string }) => Promise<void>) {
  const [email, member] = [newEmail(), makeMember(otherShelter)];
  try {
    const donor = await session("/auth/donor-signup", { email, password });
    await work({ donor, other: await session("/auth/login", member) });
  } finally {
    sql("DELETE FROM donors WHERE email = :email", { email });
    sql("DELETE FROM members WHERE email = :email", { email: member.email });
  }
}
