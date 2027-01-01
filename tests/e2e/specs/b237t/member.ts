import { withMember } from "../b194/member";
import { modelApp } from "../b71t/model";
import { test as base } from "../consoleErrors";
import { addAges } from "./setup";

type Ages = Awaited<ReturnType<typeof addAges>>;

/** ages: one public campaign for each age text, of one new shelter for each worker. All rows are deleted at the end. */
export const test = base.extend<object, { ages: Ages }>({
  baseURL: modelApp,
  ages: [async ({}, use) => withMember(addAges, use), { scope: "worker", timeout: 240_000 }],
});
