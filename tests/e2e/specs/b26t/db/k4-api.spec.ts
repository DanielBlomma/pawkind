import { expect, request as requests } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { test } from "../../consoleErrors";
import { api } from "../../b26/db/campaigns";
import { signUp } from "../../b62t/api";
import { events, sessionOf, state } from "../records";
import { campaigns } from "../setup";

const made = campaigns("in_review");

/** B-26 criterion 4: the moderator API gives 401 without login, 403 to members. */
test("k4: the moderator API refuses a visitor and members", async ({ request }) => {
  const [campaign] = made;
  const own = await signUp(await requests.newContext()); // Not in the jar of the visitor.
  const { shelter_name: name } = await (await request.get(`${api}/auth/me`, { headers: own.headers })).json();
  const shelter = state("shelter", name).id;
  const seed = await sessionOf(makeMember("paws-haven-kl"));
  const users: [string, object, number][] = [["visitor", {}, 401], ["member", seed, 403], ["new", own.headers, 403]];
  const reason = { reason: "No." };
  const [s, c] = [`/moderation/shelters/${shelter}`, `/moderation/campaigns/${campaign.slug}`];
  const calls: [string, string, object?][] = [
    ["GET", "/moderation/queue"],
    ["GET", `${s}/history`],
    ["GET", `${c}/history`],
    ["POST", `${s}/approve`],
    ["POST", `${s}/reject`, reason],
    ["POST", `${c}/approve`],
    ["POST", `${c}/reject`, reason],
  ];
  for (const [who, headers, code] of users) {
    for (const [method, path, data] of calls) {
      const answer = await request.fetch(api + path, { method, headers: { ...headers }, data });
      expect(answer.status(), `${who} ${method} ${path}`).toBe(code);
      expect(await answer.text()).not.toContain(campaign.name);
    }
  }
  expect(state("shelter", name).status).toBe("waiting_for_review");
  expect(state("campaign", campaign.slug).status).toBe("in_review");
  expect(events("campaign", campaign.slug)).toEqual([]);
  expect(events("shelter", name)).toEqual([]);
});
