#!/usr/bin/env bash
# B-166: infra/adoption-model.sh and then infra/species-model.sh, as in the deploy, with a fake gcloud and a fake curl.
# Run from the repo root:
#   bash tests/deploy/species-model.test.sh
# FAKE_MISSING has the names of the objects or folders that the fake gcloud does not find. The fake curl gives FAKE_CODE
# for a URL that contains FAKE_PUBLIC, and 403 for each other URL.
# shellcheck disable=SC2016 # the fakes expand their variables when they run.
set -uo pipefail
status=0
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
values=$(python3 -c 'import json
a, s = (json.load(open(f"ml/models/{name}-manifest.json")) for name in ("adoption", "species"))
print(a["file"], a["sha256"], s["file"], s["gate"]["file"])')
read -r adoption adoption_sha weights gate <<< "$values"
sha=$(sha256sum ml/models/species-manifest.json | cut -d' ' -f1)
adoption_dir="gs://p-1-models/adoption/$adoption_sha"
species_dir="gs://p-1-models/species/$sha"
printf '%s\n' "$adoption_dir/adoption-manifest.json" "$adoption_dir/$adoption" "$species_dir/species-manifest.json" \
  "$species_dir/$weights" "$species_dir/$gate" "$species_dir/dinov2-small.onnx" > "$work/objects"
cat > "$work/bin/gcloud" << 'FAKE'
#!/usr/bin/env bash
[ "$1 $2 $3" = "storage objects describe" ] || exit 2
grep -Fxq "$4" "$FAKE_OBJECTS" || exit 1
for missing in $FAKE_MISSING; do [[ "$4" != *"/$missing"* ]] || exit 1; done
FAKE
cat > "$work/bin/curl" << 'FAKE'
#!/usr/bin/env bash
url="${!#}"
if [ -n "$FAKE_PUBLIC" ] && [[ "$url" == *"$FAKE_PUBLIC"* ]]; then printf %s "$FAKE_CODE"; else printf 403; fi
FAKE
chmod +x "$work/bin/gcloud" "$work/bin/curl"

mount="--execution-environment gen2 --add-volume name=models,type=cloud-storage,bucket=p-1-models,readonly=true --add-volume-mount volume=models,mount-path=/models"
a=/models/adoption/$adoption_sha
s=/models/species/$sha
adoption_env=",ADOPTION_MANIFEST_PATH=$a/adoption-manifest.json,ADOPTION_MODEL_PATH=$a/$adoption"
species_env=",SPECIES_MANIFEST_PATH=$s/species-manifest.json,SPECIES_MANIFEST_SHA256=$sha,SPECIES_MODEL_PATH=$s/$weights,SPECIES_ONNX_PATH=$s/dinov2-small.onnx"

last() { sed -n "s/^$1=//p" "$work/env" | tail -1; }
# check NAME MISSING PUBLIC CODE WANT_ENV [MESSAGE]: MESSAGE is the start of the one GitHub message of the species step.
check() {
  : > "$work/env"
  export PATH="$work/bin:$PATH" PROJECT_ID=p-1 GITHUB_ENV="$work/env" FAKE_OBJECTS="$work/objects"
  export FAKE_MISSING=$2 FAKE_PUBLIC=$3 FAKE_CODE=$4
  local out want_flags="$mount" want_memory="" problem=""
  bash infra/adoption-model.sh > /dev/null || problem="the adoption step failed"
  # GitHub gives the values of the adoption step to the species step.
  out=$(API_MODEL_FLAGS=$(last API_MODEL_FLAGS) API_MODEL_ENV=$(last API_MODEL_ENV) bash infra/species-model.sh) \
    || problem="exit code not 0"
  [ -n "$5" ] || want_flags="--clear-volumes --clear-volume-mounts"
  [[ "$5" != *SPECIES* ]] || want_memory=1Gi
  [ "$(last API_MEMORY)" = "$want_memory" ] || problem="memory '$(last API_MEMORY)'"
  [ "$(last API_MODEL_FLAGS)" = "$want_flags" ] || problem="flags '$(last API_MODEL_FLAGS)'"
  [ "$(last API_MODEL_ENV)" = "$5" ] || problem="env '$(last API_MODEL_ENV)'"
  if [ -n "${6:-}" ]; then
    [[ "$out" == "::$6 title=No cat-or-dog model::"* && "$(wc -l <<< "$out")" = 1 ]] || problem="message '$out'"
  else
    [[ "$out" != *"::"* ]] || problem="message '$out'"
  fi
  if [ -z "$problem" ]; then echo "ok   $1: $out"; else echo "FAIL $1: $problem"; status=1; fi
}

check "both models" "" "" "" "$adoption_env$species_env"
check "only the adoption model" "species/" "" "" "$adoption_env" notice
check "only the species model" "adoption/" "" "" "$species_env"
check "no model" "adoption/ species/" "" "" "" notice
for name in species-manifest.json "$weights" "$gate" dinov2-small.onnx; do
  check "no $name in the bucket" "species/$sha/$name" "" "" "$adoption_env" notice
  check "$name is public (200)" "" "species/$sha/$name" 200 "$adoption_env" warning
done
check "the bucket list is public (200)" "" /storage/v1/b/p-1-models/o 200 "$adoption_env" warning
check "a species file is public, and no adoption model" "adoption/" "species/$sha/$weights" 200 "" warning
check "anonymous 401" "" "species/" 401 "$adoption_env$species_env"
for code in 404 503 000; do
  check "an anonymous request gets $code" "" "species/" "$code" "$adoption_env" warning
done
sed -i "s|species/$sha|species/$(printf '0%.0s' {1..64})|" "$work/objects"
check "only the files of another manifest in the bucket" "" "" "" "$adoption_env" notice
exit $status
