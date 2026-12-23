import { sql } from "../b28/db";
import { test } from "../consoleErrors";

/**
 * After each test of the file, the campaigns that the test approved leave Discover (status rejected). The donations
 * project runs after the chromium project and counts only the seed campaigns on Discover. Call it at the top of the file.
 */
export function hiddenAfterEach() {
  const ids: string[] = [];
  test.afterEach(() => {
    for (const slug of ids.splice(0)) sql("UPDATE campaigns SET status = 'rejected' WHERE slug = :slug", { slug });
  });
  return (id: string) => {
    ids.push(id);
    return id;
  };
}
