#!/usr/bin/env bash
# B-86: tests/deploy/no-model-file.py must fail on a private model file in the history or in an image.
# It uses a temporary git repo, a test manifest and small images FROM scratch. Run from the repo root:
#   bash tests/deploy/no-model-file.test.sh
set -uo pipefail
status=0
check=$PWD/tests/deploy/no-model-file.py
work=$(mktemp -d)
images=()
trap 'rm -rf "$work"; [ ${#images[@]} = 0 ] || docker rmi -f "${images[@]}" > /dev/null' EXIT
cd "$work" || exit 1
git init -q repo && cd repo || exit 1
git config user.email t@example.com && git config user.name t
echo '{"secret": "weights"}' > "$work/model"
sha=$(sha256sum "$work/model" | cut -d' ' -f1)
# The check reads the two manifests at their paths in the repo.
mkdir -p ml/models
echo "{\"file\": \"m.weights.json\", \"sha256\": \"$sha\"}" > ml/models/adoption-manifest.json
echo '{"file": "p.weights.json", "sha256": "'"$(printf 0%.0s {1..64})"'"}' > ml/models/manifest.json

# expect NAME WANT [IMAGE...]: WANT is 0 (pass) or 1 (fail).
expect() {
  local name=$1 want=$2 got
  shift 2
  python3 "$check" "$@" > "$work/out" 2>&1
  got=$?
  if [ "$got" = "$want" ]; then echo "ok   $name (exit $got)"; else echo "FAIL $name: exit $got"; cat "$work/out"; status=1; fi
}
commit() { git add -A && git commit -q -m "$1"; }
# image NAME FILE: an image FROM scratch with only FILE in it.
image() {
  mkdir -p "$work/ctx-$1" && cp "$2" "$work/ctx-$1/" && printf 'FROM scratch\nCOPY . /app/\n' > "$work/ctx-$1/Dockerfile"
  docker build -q -t "b86-test-$1" "$work/ctx-$1" > /dev/null && images+=("b86-test-$1")
}

echo hello > readme.txt && commit "clean"
expect "a clean history" 0
cp "$work/model" notes.json && commit "renamed model file"
expect "a renamed model file in HEAD" 1
git rm -q notes.json && commit "remove it"
expect "the renamed model file only in an old commit" 1
git reset -q --hard HEAD~2
echo '{}' > x.weights.json && commit "a name with the suffix"
expect "a tracked file that ends in .weights.json" 1
git reset -q --hard HEAD~1
echo '{}' > café.weights.json && commit "a quoted name with the suffix"
expect "a tracked file with a quoted name that ends in .weights.json" 1
git reset -q --hard HEAD~1
echo '{}' > "$(printf 'new\nline.weights.json')" && commit "a name with a newline and the suffix"
expect "a tracked file with a newline in its name that ends in .weights.json" 1
git reset -q --hard HEAD~1
git clone -q --depth 1 "file://$PWD" "$work/shallow"
cd "$work/shallow" && expect "a shallow clone" 1
cd "$work/repo" || exit 1

echo clean > "$work/clean.txt" && image clean "$work/clean.txt"
cp "$work/model" "$work/data.bin" && image renamed "$work/data.bin"
echo '{}' > "$work/y.weights.json" && image suffix "$work/y.weights.json"
expect "a clean image" 0 b86-test-clean
expect "an image with the renamed model file" 1 b86-test-clean b86-test-renamed
expect "an image with a file that ends in .weights.json" 1 b86-test-suffix
expect "an image that does not exist" 1 b86-test-none
exit $status
