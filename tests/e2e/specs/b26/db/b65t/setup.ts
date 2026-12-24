import { execFileSync } from "node:child_process";

import { expect, type APIRequestContext, type Page } from "@playwright/test";

import { makeMember } from "../../../b19/accounts";
import type { Loc } from "../../../b19/login";
import { newShelter, signUpWith } from "../../../b62/signup";
import { api } from "../campaigns";
import { sessionOf, state } from "../tester/records";

const apiDir = new URL("../../../../../../services/api", import.meta.url).pathname;
// A rejected status with no shelter.reject event: the API then gives no reason. The API cannot do it (min 1 char).
const silent = `
import os, sys
from sqlalchemy import create_engine, text
with create_engine(os.environ["DATABASE_URL"], hide_parameters=True).begin() as connection:
    sql = "UPDATE shelters SET review_status = 'rejected' WHERE name = :name"
    assert connection.execute(text(sql), {"name": sys.stdin.read()}).rowcount == 1
`;

/** A new shelter signs up in the page, then it is rejected, with the reason or with no reason. Its dashboard opens. */
export async function rejectedShelter(page: Page, request: APIRequestContext, locale: Loc, reason: string | null) {
  const shelter = newShelter();
  await signUpWith(page, shelter, locale);
  await expect(page).toHaveURL(`/${locale}/shelters`);
  if (reason) {
    const headers = await sessionOf(makeMember(null));
    const id = state("shelter", shelter.name).id;
    const answer = await request.post(`${api}/moderation/shelters/${id}/reject`, { headers, data: { reason } });
    expect(answer.status()).toBe(204);
  } else {
    execFileSync("uv", ["run", "python", "-c", silent], { cwd: apiDir, input: shelter.name });
  }
  expect(state("shelter", shelter.name).status).toBe("rejected");
  await page.reload();
  await expect(page).toHaveURL(`/${locale}/shelters`);
}
