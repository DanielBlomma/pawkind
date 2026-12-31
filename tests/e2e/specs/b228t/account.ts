import { expect, type Page } from "@playwright/test";

import { logInAs } from "../axeStates/users";
import { apiURL } from "../b20t/api";
import { makeMember } from "../b19/accounts";
import { sql } from "../b28/db";
import { newEmail, password } from "../donate/b119/donor";

/** A new donor logs in for the steps of the test. The account is deleted at the end, also when a step fails. */
export async function withDonor(page: Page, use: () => Promise<void>) {
  const data = { email: newEmail(), password };
  try {
    expect((await page.request.post(`${apiURL}/auth/donor-signup`, { data })).status()).toBe(201);
    await logInAs(page.request, data, "donor");
    await use();
  } finally {
    sql("DELETE FROM donors WHERE email = :email", { email: data.email });
  }
}

/** A new member of Paws Haven KL logs in for the steps of the test. The account is deleted at the end. */
export async function withMember(page: Page, use: () => Promise<void>) {
  const account = makeMember("paws-haven-kl");
  try {
    await logInAs(page.request, account, "shelter_member");
    await use();
  } finally {
    sql("DELETE FROM members WHERE email = :email", { email: account.email });
  }
}
