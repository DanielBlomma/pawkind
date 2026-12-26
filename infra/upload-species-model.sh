#!/usr/bin/env bash
# B-166: upload the four files of the cat-or-dog model to gs://PROJECT_ID-models/species/SHA256/ (docs/deploy.md, 12f).
# SHA256 is the SHA-256 of species-manifest.json in HEAD. Thus each manifest has its own folder, and a failed upload
# never changes an earlier model. The script uses the manifest of HEAD, not a local change of it.
# GCP_UPLOAD_KEY is the JSON key of pawkind-model-upload (objectAdmin on that bucket only). The script never prints it.
# PROJECT_ID is the project of the key.
# Do it only after check 12b gave "12b OK". Run it from the repo root, in the image of ml/Dockerfile, which has git,
# python3, gcloud and curl. Notebook 06 puts the weights file and the ONNX file in the two folders below.
# Before the upload: each local SHA-256, and an anonymous list and read must get 401 or 403.
# After the upload: each file read back must agree, and an anonymous read of each must get 401 or 403.
set -uo pipefail
url="https://storage.googleapis.com"

fail() { echo "FAIL $1"; exit 1; }
# private NAME URL: an anonymous request must get 401 or 403. -q: no local curl configuration, which can have a login.
private() {
  local code
  code=$(curl -q -s -o /dev/null -w '%{http_code}' --max-time 30 "$2")
  case "$code" in
    401 | 403) echo "ok   $1: anonymous HTTP $code" ;;
    *) fail "$1: anonymous HTTP $code, not 401 or 403" ;;
  esac
}
sha() { sha256sum "$1" | cut -d' ' -f1; }

[ -n "${GCP_UPLOAD_KEY:-}" ] || fail "GCP_UPLOAD_KEY is not set"
project=$(PYTHONPATH=ml/notebooks python3 -B -c 'import os, sys
from adoption_upload import project_id
try:
    print(project_id(os.environ["GCP_UPLOAD_KEY"]))
except ValueError as error:
    sys.exit(str(error))' 2>&1) || fail "$project"
bucket="$project-models"
umask 077
work=$(mktemp -d) && [ -d "$work" ] || fail "no temporary folder"
trap 'rm -rf "$work"' EXIT
manifest="$work/species-manifest.json"
git show HEAD:ml/models/species-manifest.json > "$manifest" || fail "no manifest in HEAD"
values=$(python3 -c 'import json, sys; m = json.load(open(sys.argv[1])); g = m["gate"]
print(m["file"], m["sha256"], g["file"], g["sha256"], m["pretrained"]["sha256"])' "$manifest") || fail "the manifest"
read -r weights weights_sha gate gate_sha onnx_sha <<< "$values"
files=("$manifest" "ml/models/$weights" "ml/models/$gate" ml/data/pretrained/dinov2-small.onnx)
expected=("$(sha "$manifest")" "$weights_sha" "$gate_sha" "$onnx_sha")
dir="$bucket/species/${expected[0]}"

for i in "${!files[@]}"; do
  name=$(basename "${files[$i]}")
  [ -f "${files[$i]}" ] || fail "${files[$i]} is not there"
  [ "$(sha "${files[$i]}")" = "${expected[$i]}" ] || fail "local SHA-256 of $name"
  echo "ok   local SHA-256 of $name: ${expected[$i]}"
done
private "bucket list" "$url/storage/v1/b/$bucket/o"
for file in "${files[@]}"; do
  private "$(basename "$file") before the upload" "$url/$dir/$(basename "$file")"
done

printf '%s' "$GCP_UPLOAD_KEY" > "$work/key.json" || fail "the key file"
export CLOUDSDK_CONFIG="$work/gcloud" CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE="$work/key.json"
mkdir "$work/back" || fail "the read-back folder"
gcloud storage cp "${files[@]}" "gs://$dir/" > /dev/null 2>&1 || fail "upload"
echo "ok   upload to gs://$dir/"
for i in "${!files[@]}"; do
  name=$(basename "${files[$i]}")
  gcloud storage cp "gs://$dir/$name" "$work/back/" > /dev/null 2>&1 || fail "read back of $name"
  [ "$(sha "$work/back/$name")" = "${expected[$i]}" ] || fail "SHA-256 of $name in the bucket"
  echo "ok   SHA-256 of $name in the bucket: ${expected[$i]}"
  private "$name" "$url/$dir/$name"
done
echo "ok   upload done"
