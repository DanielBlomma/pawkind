"""Check that the README branch protection requires each CI job.

Each job name in .github/workflows/ci.yml must be a selected check in step 4
of the README section "Branch protection". Otherwise a pull request with a
failing job can merge.

Run from the repository root: python3 -I tests/ci/check_required_checks.py
"""

import re
import sys
from pathlib import Path

ci = Path(".github/workflows/ci.yml").read_text(encoding="utf-8")
# Each job block starts with "  <id>:". GitHub shows its name, else its id.
blocks = re.split(r"^  ([A-Za-z0-9_-]+):[ \t]*$", ci.split("\njobs:\n", 1)[1], flags=re.M)
jobs = set()
for job_id, body in zip(blocks[1::2], blocks[2::2], strict=True):
    match = re.search(r"^    name:[ \t]*(.*?)[ \t]*$", body, re.M)
    if not match:
        jobs.add(job_id)
        continue
    name = match.group(1)
    if len(name) >= 2 and name[0] == name[-1] and name[0] in "\"'":
        name = name[1:-1]
    if not name or "${{" in name or "#" in name or name[0] in "\"'|>&*[{":
        sys.exit(f"FAIL: this test cannot read the name of job {job_id}: {match.group(1)}")
    jobs.add(name)

readme = Path("README.md").read_text(encoding="utf-8")
steps = [line for line in readme.splitlines() if line.startswith("4. Require status checks")]
if len(steps) != 1:
    sys.exit('FAIL: README has no single step 4 "Require status checks" in "Branch protection"')
required = set(re.findall(r"`([^`]+)`", steps[0]))

if not jobs:
    sys.exit("FAIL: no job names found in .github/workflows/ci.yml")
missing = sorted(jobs - required)
unknown = sorted(required - jobs)
if missing:
    print(f"FAIL: CI jobs that are not required checks in the README: {', '.join(missing)}")
if unknown:
    print(f"FAIL: README required checks that are not CI jobs: {', '.join(unknown)}")
if missing or unknown:
    sys.exit(1)
print(f"ok: the README requires each CI job ({', '.join(sorted(jobs))})")
