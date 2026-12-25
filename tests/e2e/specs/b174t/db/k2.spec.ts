import { makeMember } from "../../b19/accounts";
import { logIn } from "../../b19/login";
import { cookieOf } from "../../b32t/api";
import { test } from "../../consoleErrors";
import { shelter } from "./apiPhotos";
import { uploadThree } from "./uploads";
import { visitorSeesSeedPhoto } from "./visitor";

// B-174 criterion 2: run this spec two times on the same database. The run checks the page, then leaves three
// uploaded photos for the reset of its teardown. The check of the next run proves that no photo of before gives 404.
test("K2: the next e2e run opens the shelter page with no photo 404", async ({ page, browser, request, baseURL }) => {
  await visitorSeesSeedPhoto(browser, "k2");

  await logIn(page, makeMember(shelter));
  await uploadThree(request, await cookieOf(page), baseURL!);
});
