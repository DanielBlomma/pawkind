import { expect, type Locator, type Page } from "@playwright/test";

import { proofPicture, saveTimes } from "./proof";
import { sceneOf } from "./script";
import { seen } from "./seen";
import { look } from "./viewer";
import { cueOf, voiceTime } from "./voice";

/** One scene. The voice starts each step, and waits for a late page. */
export class SceneClock {
  readonly scene;
  private start = Date.now();
  private readonly times: string[] = [];
  private wait = 0;

  constructor(private readonly page: Page, private readonly number: number, private readonly voice: boolean) {
    this.scene = sceneOf(number);
  }

  private readonly now = () => Date.now() - this.start;

  /** The scene starts now. */
  readonly restart = () => (this.start = Date.now());

  /** A picture with the numbers of the scene and the step. */
  readonly picture = (step: string) => proofPicture(this.page, step);

  /** Does the step at these words. Then the viewer sees each result. */
  async step(step: string, words: string, act: () => Promise<unknown>, ...result: Locator[]) {
    const { cue, end } = cueOf(this.scene.spoken, words);
    if (this.voice) await this.page.waitForTimeout(Math.max(0, cue + this.wait - this.now()));
    await act();
    for (const target of result) await seen(target, !this.voice);
    const shown = this.now();
    this.wait += Math.max(0, shown - end - this.wait);
    this.times.push([step, cue, end, shown, words].join("\t"));
    await this.picture(step);
    await this.page.waitForTimeout(look);
  }

  /** All fits in the time of the recording. */
  end() {
    const [start, end] = this.scene.time;
    const last = Math.max(this.now(), voiceTime(this.scene.spoken) + this.wait);
    saveTimes(this.page, [...this.times, `${this.number} end ${last} of ${(end - start) * 1000}`]);
    if (this.voice) expect(last, `the time of scene ${this.number}`).toBeLessThanOrEqual((end - start) * 1000);
  }
}
