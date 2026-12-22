#!/usr/bin/env bash
# B-86: infra/adoption-model.sh with a fake gcloud and a fake curl. Run from the repo root:
#   bash tests/deploy/adoption-model.test.sh
# FAKE_MISSING is the object name that the fake gcloud does not find. FAKE_CODE is the HTTP code of the fake curl.
set -uo pipefail
status=0
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
cat > "$work/bin/gcloud" << 'EOF'
#!/usr/bin/env bash
[ "$1 $2 $3" = "storage objects describe" ] || exit 2
# Only the folder adoption/SHA256/ of the committed manifest has the pair.
[ "${4%/*}" = "gs://p-1-models/adoption/$FAKE_SHA" ] || exit 1
[ -n "${FAKE_MISSING:-}" ] && [ "${4##*/}" = "$FAKE_MISSING" ] && exit 1
exit 0
EOF
# shellcheck disable=SC2016 # the fake curl expands FAKE_CODE when it runs.
printf '#!/usr/bin/env bash\nprintf %%s "$FAKE_CODE"\n' > "$work/bin/curl"
chmod +x "$work/bin/gcloud" "$work/bin/curl"
model=$(python3 -c 'import json; print(json.load(open("ml/models/adoption-manifest.json"))["file"])')
sha=$(python3 -c 'import json; print(json.load(open("ml/models/adoption-manifest.json"))["sha256"])')

# check NAME MISSING CODE WANT [SHA]: WANT is "model" or "none". SHA is the folder of the pair in the bucket.
check() {
  : > "$work/env"
  out=$(PATH="$work/bin:$PATH" PROJECT_ID=p-1 GITHUB_ENV="$work/env" FAKE_MISSING=$2 FAKE_CODE=$3 FAKE_SHA="${5:-$sha}" \
    bash infra/adoption-model.sh) || { echo "FAIL $1: exit code not 0"; status=1; return; }
  local flags env
  flags=$(sed -n 's/^API_MODEL_FLAGS=//p' "$work/env")
  env=$(sed -n 's/^API_MODEL_ENV=//p' "$work/env")
  if [ "$4" = model ]; then
    want_flags="--execution-environment gen2 --add-volume name=models,type=cloud-storage,bucket=p-1-models,readonly=true --add-volume-mount volume=models,mount-path=/models"
    want_env=",ADOPTION_MANIFEST_PATH=/models/adoption/$sha/adoption-manifest.json,ADOPTION_MODEL_PATH=/models/adoption/$sha/$model"
  else
    want_flags="--clear-volumes --clear-volume-mounts"
    want_env=""
  fi
  if [ "$flags" = "$want_flags" ] && [ "$env" = "$want_env" ] && [ "$(wc -l < "$work/env")" = 2 ]; then
    echo "ok   $1: $(echo "$out" | head -1)"
  else
    echo "FAIL $1: flags '$flags', env '$env'"
    status=1
  fi
}

check "both files, private (403)" "" 403 model
check "both files, private (401)" "" 401 model
check "no manifest in the bucket" adoption-manifest.json 403 none
check "no model file in the bucket" "$model" 403 none
check "the model file is public (200)" "" 200 none
check "the bucket answers 404" "" 404 none
check "the bucket answers 503" "" 503 none
check "curl gets no answer (000)" "" 000 none
check "only a pair of another SHA-256 in the bucket" "" 403 none "$(printf '0%.0s' {1..64})"
exit $status
