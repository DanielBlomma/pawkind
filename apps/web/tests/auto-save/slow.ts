/** The pause of the automatic save is 1 s, so a wait for it needs more than the default time. */
export const slow = { timeout: 4000 };

/** A slow store: longer than the pause, so the automatic save starts while Send waits for the save. */
export const slowStore = () => new Promise((done) => setTimeout(done, 1300));
