import { test } from "../consoleErrors";
import { expectServerNotFound, locales, routes } from "./steps";

// Unknown ids with special characters, and a very long id.
const unknownIds = [
  "unknown",
  "%3Cscript%3Ealert(1)%3C%2Fscript%3E",
  "a%22b'c",
  "kucing%20comel",
  "a+b",
  "%00",
  "milo-vaccines;x",
  "%20milo-vaccines",
  // The next-intl link header repeats the path, so an id of 8000 characters is too long for the request client.
  "x".repeat(3000),
];

// An id with a bad percent encoding, for example a link that a chat app cut in the middle of a character.
const badlyEncodedIds = ["%", "%C3"];

for (const { name, suffix } of routes) {
  for (const locale of locales) {
    test(`${name} server HTML of /${locale}/campaigns/{unknown id}${suffix} has status 404, lang and h1`, async ({
      page,
    }) => {
      for (const id of unknownIds) await expectServerNotFound(page, `/${locale}/campaigns/${id}${suffix}`, locale);
    });

    for (const id of badlyEncodedIds) {
      // B-47: a bad percent encoding gave HTTP 500 without lang and h1.
      test(`${name} server HTML of /${locale}/campaigns/${id}${suffix} (bad encoding) has status 404, lang and h1`, async ({
        page,
      }) => {
        await expectServerNotFound(page, `/${locale}/campaigns/${id}${suffix}`, locale);
      });
    }
  }
}
