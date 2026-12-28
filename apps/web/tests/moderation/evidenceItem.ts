import { screen } from "@testing-library/react";

import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { queue } from "./queue";

export const texts = { en: en.Moderation, ms: ms.Moderation };
const [gebu] = queue.campaigns;

/** The campaign in review with this change of its evidence record. */
export const files = (change: object) => ({ ...gebu, evidence: gebu.evidence.map((file) => ({ ...file, ...change })) });

/** The links to a file of the API. */
export const links = () => screen.queryAllByRole("link").filter((link) => link.getAttribute("href")?.startsWith("/api/"));
