"""B-86: the build of notebook 04 uploads the model file and its manifest to the private bucket.

The upload uses infra/upload-adoption-model.sh, which checks the SHA-256 and that the bucket is private.
GCP_UPLOAD_KEY is the JSON key of pawkind-model-upload (#2924). The code never prints the key.
Run the notebook in the image of ml/Dockerfile, which has gcloud and curl.
"""

import json
import os
import shutil
import subprocess
from pathlib import Path

SKIPPED = "GCP_UPLOAD_KEY is not set: the upload to the private bucket is skipped."
SCRIPT = "infra/upload-adoption-model.sh"


def project_id(key: str) -> str:
    """The project id of the JSON key. It must agree with PROJECT_ID when that is set. No key data in an error."""
    try:
        found = json.loads(key)["project_id"]
    except (ValueError, TypeError, KeyError):
        found = None
    if not isinstance(found, str) or not found:
        raise ValueError("GCP_UPLOAD_KEY is not the JSON key of pawkind-model-upload.")
    if os.environ.get("PROJECT_ID", found) != found:
        raise ValueError("PROJECT_ID is not the project of GCP_UPLOAD_KEY.")
    return found


def check_upload_tools() -> None:
    """Stop before the training when the key is set, but is not a JSON key or gcloud or curl is not on PATH."""
    key = os.environ.get("GCP_UPLOAD_KEY")
    if not key:
        return
    project_id(key)
    missing = [tool for tool in ("gcloud", "curl") if shutil.which(tool) is None]
    if missing:
        raise RuntimeError(
            f"GCP_UPLOAD_KEY is set, but {' and '.join(missing)} is not on PATH. Use the image of ml/Dockerfile."
        )


def upload_model(model_file: Path, repo: Path) -> None:
    """Upload the model file and ml/models/adoption-manifest.json, or say that the upload is skipped."""
    key = os.environ.get("GCP_UPLOAD_KEY")
    if not key:
        print(SKIPPED)
        return
    env = dict(os.environ, PROJECT_ID=project_id(key))
    subprocess.run(["bash", SCRIPT, str(model_file)], cwd=repo, env=env, check=True)
