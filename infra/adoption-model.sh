#!/usr/bin/env bash
# B-86: find the adoption model in the private bucket gs://$PROJECT_ID-models (docs/deploy.md, step 11).
# The deploy workflow runs it from the repo root before the API deploy:
#   PROJECT_ID=... bash infra/adoption-model.sh
# It writes API_MODEL_FLAGS and API_MODEL_ENV to $GITHUB_ENV. With the two files in the bucket, and only when an
# anonymous request gets 401 or 403, the API mounts the bucket read-only at /models (Cloud Storage
# volumes need the second generation environment) and gets the two paths.
# In each other case, the API gets no model and shows no "Needs extra help" label. This script never fails the deploy.
set -uo pipefail
: "${PROJECT_ID:?}" "${GITHUB_ENV:?}"
file=$(python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))["file"])' ml/models/adoption-manifest.json)
bucket="$PROJECT_ID-models"

# no_model TYPE TEXT: no volume, no paths, and one GitHub message.
no_model() {
  echo "::$1 title=No adoption model::$2 The API shows no \"Needs extra help\" label."
  printf '%s\n' "API_MODEL_FLAGS=--clear-volumes --clear-volume-mounts" "API_MODEL_ENV=" >> "$GITHUB_ENV"
  exit 0
}

for name in adoption-manifest.json "$file"; do
  gcloud storage objects describe "gs://$bucket/adoption/$name" > /dev/null 2>&1 \
    || no_model notice "gs://$bucket/adoption/$name is not there or cannot be read."
done
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 30 "https://storage.googleapis.com/$bucket/adoption/$file")
case "$code" in
  401 | 403) ;;
  *) no_model warning "An anonymous request for the model file got HTTP $code, not 401 or 403." ;;
esac
{
  echo "API_MODEL_FLAGS=--execution-environment gen2 --add-volume name=models,type=cloud-storage,bucket=$bucket,readonly=true --add-volume-mount volume=models,mount-path=/models"
  echo "API_MODEL_ENV=,ADOPTION_MANIFEST_PATH=/models/adoption/adoption-manifest.json,ADOPTION_MODEL_PATH=/models/adoption/$file"
} >> "$GITHUB_ENV"
echo "The API gets the adoption model gs://$bucket/adoption/$file."
