/**
 * The webServer of the worker (B-28, services/workflows). It has no model key, so a test never calls the paid model,
 * and each draft is the template draft at once. A test of the AI draft writes the job. stubWorker.py gives a model
 * stub for a translation with a marker word in its title (B-66).
 */
export const worker = {
  command: "uv run --locked python ../../tests/e2e/stubWorker.py",
  cwd: "../../services/workflows",
  env: { PYTHONPATH: "../api:.", GEMINI_API_KEY: "" },
  wait: { stdout: /The worker runs/ },
  reuseExistingServer: !process.env.CI,
};
