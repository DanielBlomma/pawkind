/**
 * The webServer of the worker of the AI campaign draft (B-28, services/workflows). It has no model key, so a test
 * never calls the paid model, and each draft is the template draft at once. A test of the AI draft writes the job.
 */
export const worker = {
  command: "uv run --locked python -m workflows",
  cwd: "../../services/workflows",
  env: { PYTHONPATH: "../api", GEMINI_API_KEY: "" },
  wait: { stdout: /The worker runs/ },
  reuseExistingServer: !process.env.CI,
};
