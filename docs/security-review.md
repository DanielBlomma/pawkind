# Security review

## Release checks

The CI runs two security jobs on each pull request and on each push to `main`. A red job stops the merge
(README, "Branch protection"). You can run the same commands on your computer, from the repo root. They need
Docker, bash and python3.

### Dependency audit (job `audit`)

```sh
bash tests/ci/dependency-audit.sh
```

- The script runs osv-scanner v2.8.1 on the lock files `services/api/uv.lock`, `services/workflows/uv.lock`,
  `ml/uv.lock` and `pnpm-lock.yaml` (the npm packages of `apps/web` and the other workspace packages). The
  development packages are included.
- Each finding is one line: `finding` or `CRITICAL`, the lock file, the package, the version, the advisory ids,
  the CVSS score (`score=`), the advisory label (`label=`) and the versions that fix it (`fix=`). The last line
  gives the count of findings and of critical findings.
- A finding is critical when its score is 9.0 or more, or when its label is `CRITICAL`.
- The job fails (exit 1) only on a critical finding. Findings of a lower severity show in the log, but the job
  stays green. The job also fails when osv-scanner cannot do the scan.
- Fix a critical finding: update the package to a version in `fix=` (`uv lock --upgrade-package NAME` in the
  folder of the uv project, or `pnpm update NAME`). Then run the script again.

### Secret scan (job `secrets`)

```sh
bash tests/ci/secret-scan.sh
```

- Run it in a full clone (not shallow). The script runs gitleaks v8.30.1 with the rules in
  `tests/deploy/gitleaks.toml`.
- Scan 1: each commit of `HEAD`, also the changes that a merge commit adds. On a pull request, `HEAD` is the merge
  commit, thus the scan includes each commit of the pull request.
- Scan 2: the files that git tracks.
- The job fails (exit 1) when a scan finds a secret. The log shows only `ok` or `FAIL` for each scan, because a
  finding can show a secret also in a file name, and the CI log is public.
- To find the place of a finding, run gitleaks on your computer, not in the CI. It shows the rule, the file, the
  line (and the commit), with the value redacted. For a finding in the commits of `HEAD`:

  ```sh
  docker run --rm -v "$PWD:/repo:ro" zricethezav/gitleaks:v8.30.1 git /repo \
    --log-opts="HEAD --diff-merges=first-parent" --config /repo/tests/deploy/gitleaks.toml --redact --verbose
  ```

  For a finding in the tracked files (the same archive as the CI, also with your local changes):

  ```sh
  git ls-files -z | tar --null -T - -cf - | docker run -i --rm -v "$PWD:/repo:ro" --entrypoint sh \
    zricethezav/gitleaks:v8.30.1 -c "mkdir /scan && tar -xf - -C /scan && gitleaks dir /scan \
    --config /repo/tests/deploy/gitleaks.toml --redact --verbose"
  ```
- If the scan finds a real secret, revoke the secret first, because the repo is public. Then remove it from the
  code.
- `tests/deploy/k4-secrets.sh` is a larger check of the deploy. It also scans all branches and the logs.
