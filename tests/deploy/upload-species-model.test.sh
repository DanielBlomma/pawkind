#!/usr/bin/env bash
# B-166: infra/upload-species-model.sh with a fake gcloud, a fake curl and fake files. Run from the repo root:
#   bash tests/deploy/upload-species-model.test.sh
# The fake gcloud copies to and from the folder $FAKE_BUCKET. The fake curl gives FAKE_LIST for the bucket list, 401 for
# an object that is not in the folder, and 403 for an object that is in it. FAKE_PUBLIC names an object that gives 200.
set -uo pipefail
status=0
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
w="$work/w"
mkdir -p "$work/bin" "$work/tmp" "$w/ml/models" "$w/ml/notebooks" "$w/ml/data/pretrained" "$w/infra"
cat > "$work/bin/gcloud" << 'EOF'
#!/usr/bin/env bash
[ "$1 $2" = "storage cp" ] && [ "$(cat "$CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE")" = "$FAKE_KEY" ] || exit 2
shift 2
dest=${*: -1}
# gs://BUCKET/PATH is the file $FAKE_BUCKET/BUCKET/PATH. FAKE_BROKEN names the object that gets other bytes.
# FAKE_BROKEN=stop copies the first file and then fails.
for src in "${@:1:$#-1}"; do
  case "$dest" in
    gs://*)
      to="$FAKE_BUCKET/${dest#gs://}" && mkdir -p "$to" && cp "$src" "$to" || exit 1
      [ "${FAKE_BROKEN:-}" != "$(basename "$src")" ] || echo x >> "$to/$(basename "$src")"
      [ "${FAKE_BROKEN:-}" != stop ] || exit 1 ;;
    *) cp "$FAKE_BUCKET/${src#gs://}" "$dest" || exit 1 ;;
  esac
done
EOF
cat > "$work/bin/curl" << 'EOF'
#!/usr/bin/env bash
[ "$1" = -q ] || { printf 000; exit 2; }
u=${*: -1}
case "$u" in
  */storage/v1/b/p-1-models/o) printf %s "$FAKE_LIST"; exit ;;
esac
there=before
[ -e "$FAKE_BUCKET/${u#https://storage.googleapis.com/}" ] && there=after
case "$there $FAKE_PUBLIC" in
  "$there $there-$(basename "$u")") printf 200 ;;
  before*) printf 401 ;;
  *) printf 403 ;;
esac
EOF
chmod +x "$work/bin/gcloud" "$work/bin/curl"
cp infra/upload-species-model.sh "$w/infra/"
cp ml/notebooks/adoption_upload.py "$w/ml/notebooks/"
# The first line of a PEM private key is in two parts, so that secret scans do not see a key here.
key='{"type": "service_account", "project_id": "p-1", "token_uri": "https://oauth2.googleapis.com/token",
  "client_email": "pawkind-model-upload@p-1.iam.gserviceaccount.com",
  "private_key": "-----BEGIN ''PRIVATE KEY-----\nfake-key-value-b166"}'
weights=ml/models/w.weights.json gate=ml/models/g.json onnx=ml/data/pretrained/dinov2-small.onnx
manifest=ml/models/species-manifest.json
sum() { sha256sum "$1" | cut -d' ' -f1; }
# good: the three files and the manifest agree.
good() { for f in "$weights" "$gate" "$onnx"; do echo "fake $f" > "$w/$f"; done; cp "$work/manifest" "$w/$manifest"; }
touch "$work/manifest" && good
printf '{"file": "w.weights.json", "sha256": "%s", "pretrained": {"sha256": "%s"}, "gate": {"file": "g.json", "sha256": "%s"}}\n' \
  "$(sum "$w/$weights")" "$(sum "$w/$onnx")" "$(sum "$w/$gate")" > "$work/manifest"
good
git -C "$w" init -q && git -C "$w" add "$manifest" \
  && git -C "$w" -c user.name=t -c user.email=t@example.org commit -qm manifest || exit 1
folder="p-1-models/species/$(sum "$work/manifest")"

# check NAME WANT TEXT: WANT is ok or FAIL. TEXT must be in the last line. The key and the key file must not stay.
check() {
  local out got=ok
  rm -rf "$work/bucket" && mkdir "$work/bucket"
  [ -z "${EARLIER:-}" ] || { mkdir -p "$work/bucket/p-1-models/species/old" && echo old > "$work/bucket/p-1-models/species/old/f"; }
  out=$(unset PROJECT_ID && { [ -z "${PROJECT:-}" ] || export PROJECT_ID="$PROJECT"; } && cd "$w" \
    && TMPDIR="${TMP_AT:-$work/tmp}" PATH="$work/bin:$PATH" FAKE_BUCKET="$work/bucket" \
    FAKE_KEY="$key" GCP_UPLOAD_KEY="${KEY-$key}" FAKE_BROKEN="${BROKEN:-}" FAKE_LIST="${LIST:-401}" \
    FAKE_PUBLIC="${PUBLIC:-}" bash infra/upload-species-model.sh 2>&1) || got=FAIL
  if [ "$got" = "$2" ] && [[ "$(echo "$out" | tail -1)" == *"$3"* && "$out" != *fake-key-value* ]] \
    && [ -z "$(ls -A "$work/tmp")" ]; then echo "ok   $1: $(echo "$out" | tail -1)"
  else echo "FAIL $1: $got"; echo "$out"; ls -A "$work/tmp"; status=1; fi
}
# expect NAME COMMAND...: the command must pass.
expect() { local name=$1; shift; if "$@"; then echo "ok   $name"; else echo "FAIL $name"; status=1; fi; }
# empty: nothing is in the bucket.
empty() { [ -z "$(ls -A "$work/bucket")" ]; }

check "a private bucket" ok "upload done"
files=$(cd "$work/bucket" && find . -type f | sort)
expect "the four files are in species/SHA256/, and no other file" [ "$files" = "$(printf './%s\n' "$folder/dinov2-small.onnx" \
  "$folder/g.json" "$folder/species-manifest.json" "$folder/w.weights.json")" ]

KEY="" check "no key" FAIL "GCP_UPLOAD_KEY is not set"
expect "nothing is uploaded" empty
KEY=0123456789abcdef-fake-key-value check "the key is not JSON" FAIL "GCP_UPLOAD_KEY is not the JSON key"
expect "nothing is uploaded" empty
KEY='{"private_key": "fake-key-value"}' check "the key is other JSON" FAIL "GCP_UPLOAD_KEY is not the JSON key"
expect "nothing is uploaded" empty
PROJECT=other check "PROJECT_ID is a different project" FAIL "PROJECT_ID is not the project of GCP_UPLOAD_KEY"
expect "nothing is uploaded" empty
LIST=200 check "the bucket list is public" FAIL "bucket list: anonymous HTTP 200"
expect "nothing is uploaded" empty
TMP_AT=/missing-b166 check "no temporary folder" FAIL "no temporary folder"
expect "nothing is uploaded" empty

for f in "$weights" "$gate" "$onnx"; do
  name=$(basename "$f")
  echo x >> "$w/$f"
  check "$name has a wrong SHA-256" FAIL "local SHA-256 of $name"
  expect "nothing is uploaded" empty
  rm "$w/$f"
  check "$name is not there" FAIL "$f is not there"
  expect "nothing is uploaded" empty
  good
done
for name in species-manifest.json w.weights.json g.json dinov2-small.onnx; do
  PUBLIC="before-$name" check "$name is public before the upload" FAIL "$name before the upload: anonymous HTTP 200"
  expect "nothing is uploaded" empty
  PUBLIC="after-$name" check "$name is public after the upload" FAIL "$name: anonymous HTTP 200"
  BROKEN=$name check "$name has other bytes in the bucket" FAIL "SHA-256 of $name in the bucket"
done
BROKEN=stop EARLIER=1 check "the upload stops after the first file" FAIL "upload"
expect "the earlier model did not change" [ "$(cat "$work/bucket/p-1-models/species/old/f")" = old ]

# A local change of the manifest changes no path and no content: the script uses the manifest of HEAD.
echo '{"file": "other"}' > "$w/$manifest"
check "a local change of the manifest" ok "upload done"
expect "the bucket has the manifest of HEAD" cmp "$work/manifest" "$work/bucket/$folder/species-manifest.json"
exit $status
