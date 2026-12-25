import { locales } from "../b19/login";

/** Each language at each width of the criteria. */
export const cases = locales.flatMap((locale) => [1280, 390].map((width) => ({ locale, width })));
