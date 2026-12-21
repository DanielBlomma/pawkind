"""B-86: the last cell of notebook 04 runs the real upload script, with a fake gcloud and a fake storage."""

import hashlib
import json
import os
import shutil
from pathlib import Path

import adoption_upload

REPO = Path(__file__).resolve().parents[2]
GCLOUD = """#!/usr/bin/env bash
# gs://BUCKET/PATH is the file $FAKE_BUCKET/PATH.
shift 2; dest=${*: -1}
for src in "${@:1:$#-1}"; do
  case "$dest" in
    gs://*) mkdir -p "$FAKE_BUCKET/${dest#gs://*/}" && cp "$src" "$FAKE_BUCKET/${dest#gs://*/}" ;;
    *) cp "$FAKE_BUCKET/${src#gs://*/}" "$dest" ;;
  esac
done
"""
CURL = "#!/usr/bin/env bash\nprintf 403\n"


def test_the_last_cell_uploads_the_pair_to_its_sha256_folder(monkeypatch, tmp_path, capfd):
    nb = json.loads((REPO / "ml/notebooks/04-adoption.ipynb").read_text(encoding="utf-8"))
    assert "".join(nb["cells"][-1]["source"]) == "upload_model(model_file, ML_DIR.parent)"
    repo, bin_dir, bucket = tmp_path / "repo", tmp_path / "bin", tmp_path / "bucket"
    (repo / "ml/models").mkdir(parents=True)
    (repo / "infra").mkdir()
    bin_dir.mkdir()
    shutil.copy(REPO / "infra/upload-adoption-model.sh", repo / "infra")
    model = repo / "ml/models/m.weights.json"
    model.write_text('{"fake": "model"}')
    sha = hashlib.sha256(model.read_bytes()).hexdigest()
    (repo / "ml/models/adoption-manifest.json").write_text(json.dumps({"file": model.name, "sha256": sha}))
    for name, text in {"gcloud": GCLOUD, "curl": CURL}.items():
        (bin_dir / name).write_text(text)
        (bin_dir / name).chmod(0o755)
    monkeypatch.setenv("PATH", f"{bin_dir}:{os.environ['PATH']}")
    monkeypatch.setenv("FAKE_BUCKET", str(bucket))
    monkeypatch.setenv("GCP_UPLOAD_KEY", json.dumps({"project_id": "p-1", "private_key": "fake-key-value"}))
    monkeypatch.delenv("PROJECT_ID", raising=False)

    adoption_upload.check_upload_tools()
    adoption_upload.upload_model(model, repo)

    folder = bucket / "adoption" / sha
    assert (folder / model.name).read_bytes() == model.read_bytes()
    assert (folder / "adoption-manifest.json").exists()
    out = capfd.readouterr().out
    assert "ok   upload done" in out and "fake-key-value" not in out

