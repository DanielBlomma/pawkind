#!/usr/bin/env bash
# B-86: the factory uploads the adoption model file and its manifest to gs://$PROJECT_ID-models/adoption/SHA256/ (#2924).
# Each pair has its own folder, named by the SHA-256 of the model file. Thus a failed upload never changes an earlier pair.
# GCP_UPLOAD_KEY is the JSON key of pawkind-model-upload (objectAdmin on that bucket only). The script never prints it.
# Do it only after Daniel's check 11b (docs/deploy.md) gave "11b OK". Run it from the repo root in the gcloud image:
#   tar -c infra/upload-adoption-model.sh ml/models/adoption-manifest.json -C MODEL_DIR MODEL_FILE_NAME \
#     | docker run -i --rm -e GCP_UPLOAD_KEY -e PROJECT_ID gcr.io/google.com/cloudsdktool/google-cloud-cli:slim \
#       bash -c 'mkdir /w && cd /w && tar -x && bash infra/upload-adoption-model.sh MODEL_FILE_NAME'
# Before the upload: the local SHA-256, and an anonymous list and read must get 401 or 403.
# After the upload: the two files read back must agree, and an anonymous read of each must get 401 or 403.
set -uo pipefail
manifest=ml/models/adoption-manifest.json
model=${1:?the model file}
bucket="${PROJECT_ID:?}-models"
url="https://storage.googleapis.com"

fail() { echo "FAIL $1"; exit 1; }
# private NAME URL: an anonymous request must get 401 or 403.
private() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "$2")
  case "$code" in
    401 | 403) echo "ok   $1: anonymous HTTP $code" ;;
    *) fail "$1: anonymous HTTP $code, not 401 or 403" ;;
  esac
}
sha() { sha256sum "$1" | cut -d' ' -f1; }

[ -n "${GCP_UPLOAD_KEY:-}" ] || fail "GCP_UPLOAD_KEY is not set"
file=$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["file"])' "$manifest") || fail "no manifest"
expected=$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["sha256"])' "$manifest")
[ "$(basename "$model")" = "$file" ] || fail "the model file is not $file"
echo "$expected" | grep -Eq '^[0-9a-f]{64}$' && [ "$(sha "$model")" = "$expected" ] || fail "local SHA-256"
echo "ok   local SHA-256"
dir="$bucket/adoption/$expected"
private "bucket list" "$url/storage/v1/b/$bucket/o"
private "model file before the upload" "$url/$dir/$file"

umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
printf '%s' "$GCP_UPLOAD_KEY" > "$work/key.json"
export CLOUDSDK_CONFIG="$work/gcloud" CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE="$work/key.json"
mkdir "$work/back"
gcloud storage cp "$model" "$manifest" "gs://$dir/" > /dev/null 2>&1 || fail "upload"
echo "ok   upload to gs://$dir/"
gcloud storage cp "gs://$dir/$file" "gs://$dir/adoption-manifest.json" "$work/back/" \
  > /dev/null 2>&1 || fail "read back"
cmp -s "$manifest" "$work/back/adoption-manifest.json" || fail "the manifest in the bucket is not the same"
[ "$(sha "$work/back/$file")" = "$expected" ] || fail "SHA-256 of the model file in the bucket"
echo "ok   SHA-256 of the model file in the bucket, and the same manifest"
private "model file" "$url/$dir/$file"
private "manifest" "$url/$dir/adoption-manifest.json"
echo "ok   upload done"
