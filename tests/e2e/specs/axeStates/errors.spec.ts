import { test } from "../consoleErrors";
import { accessStates } from "./access";
import { notFoundStates } from "./notFound";
import { scanStates } from "./run";

// B-138 T3: the not-found pages, the wrong queries and the pages of another role. A not-found page is a 404 document.
test.use({ document404: true });

scanStates([...notFoundStates, ...accessStates]);
