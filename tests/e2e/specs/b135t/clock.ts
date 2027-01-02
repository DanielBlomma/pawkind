import { expect, type Locator, type Page } from "@playwright/test";

import { proofPicture, saveTimes } from "./proof";
import { sceneOf } from "./script";
import { look, seen } from "./viewer";
import { cueOf, voiceTime } from "./voice";

/** One scene. A step starts at its words, and the voice waits for a late page. */
export class SceneClock {
  readonly scene;
  private start = Date.now();
  private readonly times: string[] = [];
  private wait = 0;

  constructor(private readonly page: Page, private readonly number: number, private readonly voice: boolean) {
    this.scene = sceneOf(number);
  }

  private readonly now = () => Date.now() - this.start;

  /** The page is open at its place: the scene starts now. */
  readonly restart = () => (this.start = Date.now());

  /** Does the step at these words. Then the viewer sees each result. */
  async step(words: string, act: () => Promise<unknown>, ...result: Locator[]) {
    const { cue, end } = cueOf(this.scene.spoken, words);
    if (this.voice) await this.page.waitForTimeout(Math.max(0, cue + this.wait - this.now()));
    await act();
    await expect(this.page.locator('input[autocomplete^="cc-"]')).toHaveCount(0);
    for (const target of result) {
      if (!this.voice) await target.scrollIntoViewIfNeeded();
      await seen(target);
    }
    const shown = this.now();
    this.wait += Math.max(0, shown - end - this.wait);
    this.times.push(`${this.number} voice ${Math.round(cue)}-${Math.round(end)} shown ${shown} ${words}`);
    await proofPicture(this.page, `scene${this.number}-${this.times.length}`);
    await this.page.waitForTimeout(look);
  }

  /** The steps and the voice fit in the time of the scene. */
  end() {
    const [start, end] = this.scene.time;
    const last = Math.max(this.now(), voiceTime(this.scene.spoken) + this.wait);
    saveTimes(this.page, [...this.times, `${this.number} end ${last} of ${(end - start) * 1000}`]);
    expect(last, `the time of scene ${this.number}`).toBeLessThanOrEqual((end - start) * 1000);
  }
}
