"""Print the findings of an osv-scanner JSON report and fail on a critical finding.

A finding is critical when its CVSS score is 9.0 or more, or when an advisory has the
label CRITICAL (some advisories have the label but no score). Each other finding is only
printed. Exit 1 on a critical finding, else 0.

Run: python3 -I tests/ci/audit_report.py REPORT.json
"""

import json
import sys


def fixes(vuln: dict, name: str) -> set[str]:
    """The versions that fix the advisory for the package."""
    return {
        event["fixed"]
        for affected in vuln.get("affected", [])
        if affected.get("package", {}).get("name", "").lower() == name.lower()
        for rng in affected.get("ranges", [])
        if rng.get("type") != "GIT"
        for event in rng.get("events", [])
        if "fixed" in event
    }


def report(data: dict) -> int:
    critical = 0
    count = 0
    for result in data.get("results", []):
        path = result["source"]["path"].removeprefix("/src/")
        for pkg in result.get("packages", []):
            name, version = pkg["package"]["name"], pkg["package"]["version"]
            vulns = {v["id"]: v for v in pkg.get("vulnerabilities", [])}
            for group in pkg.get("groups", []):
                ids = group["ids"]
                score = group.get("max_severity") or ""
                labels = {
                    str(vulns.get(i, {}).get("database_specific", {}).get("severity", "")).upper()
                    for i in ids
                }
                labels.discard("")
                fixed = sorted(set().union(*(fixes(vulns.get(i, {}), name) for i in ids)))
                is_critical = (score and float(score) >= 9.0) or "CRITICAL" in labels
                count += 1
                critical += bool(is_critical)
                print(
                    f"{'CRITICAL' if is_critical else 'finding '} {path}: {name} {version}"
                    f" {','.join(ids)} score={score or 'none'}"
                    f" label={','.join(sorted(labels)) or 'none'}"
                    f" fix={','.join(fixed) or 'none'}"
                )
    print(f"{count} findings, {critical} critical")
    return 1 if critical else 0


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as file:
        sys.exit(report(json.load(file)))
