import { cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { CampaignProgress } from "../../components/CampaignProgress";
import { makeShareImage } from "../../lib/shareImage/makeShareImage";
import { useShareImage } from "../../lib/shareImage/useShareImage";
import { renderIn } from "../helpers/renderIn";

vi.mock("../../lib/shareImage/makeShareImage", () => ({ makeShareImage: vi.fn(async () => null) }));
afterEach(cleanup);

function Maker() {
  const make = useShareImage();
  return <button onClick={() => void make("milo", "vertical")}>Make</button>;
}

const amounts = [
  { raised: 120, target: 400, full: 0.3 },
  { raised: 1234.5, target: 1000, full: 1 },
  { raised: 1234567.5, target: 50000, full: 1 },
  { raised: 0, target: 400, full: 0 },
];

test.each(["en", "ms"] as const)("the image has the words and the progress of the campaign page (%s)", (locale) => {
  const page = renderIn(locale, <Maker />);
  page.getByRole("button").click();
  const [id, size, words] = vi.mocked(makeShareImage).mock.lastCall!;
  expect([id, size, words.locale, words.demo]).toEqual(["milo", "vertical", locale, "Demo"]);
  for (const { full, ...campaign } of amounts) {
    const { container } = renderIn(locale, <CampaignProgress campaign={campaign} />);
    const shown = container.querySelector(".campaign-progress-text")!.textContent;
    expect(words.progress(campaign)).toEqual({ text: shown, full });
  }
});
