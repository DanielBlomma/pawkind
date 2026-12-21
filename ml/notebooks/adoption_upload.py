"""B-86: the build of notebook 04 uploads the model file and its manifest to the private bucket.

The upload uses infra/upload-adoption-model.sh, which checks the SHA-256 and that the bucket is private.
GCP_UPLOAD_KEY is the JSON key of pawkind-model-upload (#2924). The code never prints the key.
"""

import json
import os
import shutil
import subprocess
from pathlib import Path

SKIPPED = "GCP_UPLOAD_KEY is not set: the upload to the private bucket is skipped."
SCRIPT = "infra/upload-adoption-model.sh"


def check_upload_tools() -> None:
    """Stop before the training when the key is set and gcloud or curl is not on PATH."""
    if not os.environ.get("GCP_UPLOAD_KEY"):
        return
    missing = [tool for tool in ("gcloud", "curl") if shutil.which(tool) is None]
    if missing:
        raise RuntimeError(
            f"GCP_UPLOAD_KEY is set, but {' and '.join(missing)} is not on PATH. The upload needs both."
        )


def project_id(key: str) -> str:
    """The project id of the JSON key, with no part of the key in the error."""
    try:
        return json.loads(key)["project_id"]
    except (ValueError, TypeError, KeyError):
        raise ValueError("GCP_UPLOAD_KEY is not the JSON key of pawkind-model-upload.") from None


def upload_model(model_file: Path, repo: Path) -> None:
    """Upload the model file and ml/models/adoption-manifest.json, or say that the upload is skipped."""
    key = os.environ.get("GCP_UPLOAD_KEY")
    if not key:
        print(SKIPPED)
        return
    env = dict(os.environ)
    env["PROJECT_ID"] = env.get("PROJECT_ID") or project_id(key)
    subprocess.run(["bash", SCRIPT, str(model_file)], cwd=repo, env=env, check=True)
