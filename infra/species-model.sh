#!/usr/bin/env bash
# B-166: find the cat-or-dog model in the private bucket gs://$PROJECT_ID-models (docs/deploy.md, step 12g).
# The four files are in the folder species/SHA256/, with the SHA-256 of the committed species-manifest.json
# (infra/upload-species-model.sh).
# The deploy workflow runs it from the repo root after infra/adoption-model.sh, before the API deploy:
#   PROJECT_ID=... API_MODEL_ENV=... bash infra/species-model.sh
# API_MODEL_ENV has the paths of the adoption model, or is empty. With the four files in the bucket, and only when an
# anonymous list and an anonymous read of each file get 401 or 403, this script adds the species settings to it and
# mounts the bucket (the same mount as infra/adoption-model.sh). The last value in $GITHUB_ENV is the one that counts.
# It also writes API_MEMORY=1Gi: with this model the API needs more than 512 MiB (docs/deploy.md, step 12g).
# In each other case, it writes no settings: the API keeps the result of infra/adoption-model.sh and suggests no type.
# This script never fails the deploy. The API checks the SHA-256 of each file when it starts, also of the manifest.
set -uo pipefail
: "${PROJECT_ID:?}" "${GITHUB_ENV:?}"
manifest=ml/models/species-manifest.json
sha=$(sha256sum "$manifest" | cut -d' ' -f1)
read -r weights gate < <(python3 -c 'import json, sys; m = json.load(open(sys.argv[1])); print(m["file"], m["gate"]["file"])' \
  "$manifest")
onnx=dinov2-small.onnx
bucket="$PROJECT_ID-models"
dir="species/$sha"
url="https://storage.googleapis.com"

# no_model TYPE TEXT: no species settings, and one GitHub message.
no_model() {
  echo "::$1 title=No cat-or-dog model::$2 The API suggests no type for a photo."
  exit 0
}
# private NAME URL: an anonymous request must get 401 or 403. -q: no local curl configuration, which can have a login.
private() {
  local code
  code=$(curl -q -s -o /dev/null -w '%{http_code}' --max-time 30 "$2")
  case "$code" in
    401 | 403) ;;
    *) no_model warning "An anonymous request for $1 got HTTP $code, not 401 or 403." ;;
  esac
}

files=(species-manifest.json "$weights" "$gate" "$onnx")
for name in "${files[@]}"; do
  gcloud storage objects describe "gs://$bucket/$dir/$name" > /dev/null 2>&1 \
    || no_model notice "gs://$bucket/$dir/$name is not there or cannot be read."
done
private "the bucket list" "$url/storage/v1/b/$bucket/o"
for name in "${files[@]}"; do
  private "$name" "$url/$bucket/$dir/$name"
done
{
  echo "API_MODEL_FLAGS=--execution-environment gen2 --add-volume name=models,type=cloud-storage,bucket=$bucket,readonly=true --add-volume-mount volume=models,mount-path=/models"
  echo "API_MEMORY=1Gi"
  echo "API_MODEL_ENV=${API_MODEL_ENV:-},SPECIES_MANIFEST_PATH=/models/$dir/species-manifest.json,SPECIES_MANIFEST_SHA256=$sha,SPECIES_MODEL_PATH=/models/$dir/$weights,SPECIES_ONNX_PATH=/models/$dir/$onnx"
} >> "$GITHUB_ENV"
echo "The API gets the cat-or-dog model gs://$bucket/$dir/."
