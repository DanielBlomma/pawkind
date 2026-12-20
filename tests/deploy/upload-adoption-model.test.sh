#!/usr/bin/env bash
# B-86: infra/upload-adoption-model.sh with a fake gcloud, a fake curl and a fake model. Run from the repo root:
#   bash tests/deploy/upload-adoption-model.test.sh
# The fake gcloud copies to and from the folder $FAKE_BUCKET. The fake curl gives FAKE_BEFORE for an object that
# is not in the folder, FAKE_AFTER for an object that is in it, and FAKE_LIST for the bucket list.
set -uo pipefail
status=0
root=$PWD
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
key='{"private_key": "fake-key-value-b86"}'
mkdir -p "$work/bin" "$work/w/ml/models" "$work/w/infra"
cat > "$work/bin/gcloud" << 'EOF'
#!/usr/bin/env bash
[ "$1 $2" = "storage cp" ] && [ "$(cat "$CLOUDSDK_AUTH_CREDENTIAL_FILE_OVERRIDE")" = "$FAKE_KEY" ] || exit 2
shift 2
dest=${*: -1}
for src in "${@:1:$#-1}"; do
  case "$dest" in
    gs://*) [ -z "${FAKE_BROKEN:-}" ] && cp "$src" "$FAKE_BUCKET/" || echo x >> "$FAKE_BUCKET/$(basename "$src")" ;;
    *) cp "$FAKE_BUCKET/$(basename "$src")" "$dest" || exit 1 ;;
  esac
done
EOF
cat > "$work/bin/curl" << 'EOF'
#!/usr/bin/env bash
u=${*: -1}
case "$u" in
  */storage/v1/b/*) printf %s "$FAKE_LIST" ;;
  *) [ -e "$FAKE_BUCKET/$(basename "$u")" ] && printf %s "$FAKE_AFTER" || printf %s "$FAKE_BEFORE" ;;
esac
EOF
chmod +x "$work/bin/gcloud" "$work/bin/curl"
cp infra/upload-adoption-model.sh "$work/w/infra/"
echo '{"fake": "model"}' > "$work/w/m.weights.json"
sha=$(sha256sum "$work/w/m.weights.json" | cut -d' ' -f1)
echo "{\"file\": \"m.weights.json\", \"sha256\": \"$sha\"}" > "$work/w/ml/models/adoption-manifest.json"

# check NAME WANT LIST BEFORE AFTER [KEY [BROKEN [FILE]]]: WANT is 0 (pass) or 1 (fail).
check() {
  rm -rf "$work/bucket" && mkdir "$work/bucket"
  local out got
  out=$(cd "$work/w" && PATH="$work/bin:$PATH" PROJECT_ID=p-1 FAKE_BUCKET="$work/bucket" FAKE_KEY="$key" \
    GCP_UPLOAD_KEY="${6-$key}" FAKE_BROKEN="${7:-}" FAKE_LIST=$3 FAKE_BEFORE=$4 FAKE_AFTER=$5 \
    bash infra/upload-adoption-model.sh "${8:-m.weights.json}" 2>&1)
  got=$?
  if [ "$got" != "$2" ] || [[ "$out" == *fake-key-value* ]]; then
    echo "FAIL $1: exit $got"; echo "$out"; status=1
  else echo "ok   $1: $(echo "$out" | tail -1)"; fi
}

check "private bucket" 0 401 401 403
check "no key" 1 401 401 403 ""
check "the bucket list is public" 1 200 401 403
check "the bucket gives public reads (404 before)" 1 403 404 403
check "the object is public after the upload" 1 401 401 200
check "the bucket has other bytes" 1 401 401 403 "$key" broken
check "the model file is not the file of the manifest" 1 401 401 403 "$key" "" other.json
echo '{"fake": "changed"}' > "$work/w/m.weights.json"
check "the local file has another SHA-256" 1 401 401 403
cd "$root" && exit $status
