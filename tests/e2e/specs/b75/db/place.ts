import { expect, type APIRequestContext } from "@playwright/test";
import { execFileSync } from "node:child_process";

import { newShelter } from "../../b62/signup";
import { api } from "../../b62t/api";
import { approve } from "../../b62t/review";

const dir = new URL("../../../../../services/api", import.meta.url).pathname;

// The place of one shelter in the database of the API. An empty place is no place.
const update = `
import os, sys
from sqlalchemy import create_engine, text
query = text("UPDATE shelters SET location = :place WHERE slug = :id OR CAST(id AS text) = :id")
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    c.execute(query, {"place": sys.argv[2] or None, "id": sys.argv[1]})
`;

/** Sets the place of the shelter (the B-66 place id), or removes it with "". */
export function setPlace(id: string, place: string) {
  execFileSync("uv", ["run", "python", "-c", update, id, place], { cwd: dir, encoding: "utf8" });
}

/** A new approved shelter in this place, as after the B-66 place select. */
export async function shelterIn(request: APIRequestContext, place: string) {
  const shelter = newShelter();
  const data = { shelter_name: shelter.name, email: shelter.email, password: shelter.password };
  const answer = await request.post(`${api}/auth/signup`, { data });
  expect(answer.status()).toBe(201);
  const id: string = (await answer.json()).shelter_id;
  approve(id);
  setPlace(id, place);
  return { ...shelter, id };
}
