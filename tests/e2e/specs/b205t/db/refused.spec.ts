import { expect } from "@playwright/test";

import { openEdit } from "../../b75/edit";
import { texts } from "../../b75/shelter";
import { faults } from "../faults";
import { test } from "../members";
import { bigPhoto } from "../photo";
import { expectOwnPhoto } from "../same";
import { expectSameTime, expectStatus, send } from "../upload";

const t = texts.en.ShelterEdit;

// B-205: one of two uploads at the same time fails. The other photo is saved, and a later upload also works.
for (const { name, make, status, text } of faults) {
  test(`${name} and a correct photo at the same time: the correct photo is saved`, async ({ members }) => {
    test.setTimeout(120_000);
    const [first, second] = members;
    for (const { page, id } of members) await openEdit(page, `/en/shelter/${id}?edit=1`);
    const [bad, dog, cat] = [await make(first.page), await bigPhoto(second.page, "dog"), await bigPhoto(first.page, "cat")];

    const sent = await Promise.all([send(first.page, bad), send(second.page, dog)]);
    expect(sent.map((one) => one.status)).toEqual([status, 200]);
    expectSameTime(sent);
    await expectStatus(first.page, text);
    await expectStatus(second.page, t.saved);
    await expectOwnPhoto(second.page, dog, cat);

    expect((await send(first.page, cat)).status).toBe(200);
    await expectStatus(first.page, t.saved);
    await expectOwnPhoto(first.page, cat, dog);
    await expectOwnPhoto(second.page, dog, cat);
    expect(first.errors().map((error) => /status of (\d+) /.exec(error)?.[1])).toEqual([String(status)]);
    expect(second.errors()).toEqual([]);
  });
}
