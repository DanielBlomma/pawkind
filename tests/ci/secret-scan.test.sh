#!/usr/bin/env bash
# B-232 and B-234: tests/ci/secret-scan.sh with temporary git repos and the real gitleaks image (Docker is necessary).
# Each case starts from the clean repo of case A, which passes. Thus only the change of the case can be the cause.
# The linked worktree (I) and the shallow clone (J) come from the repo of case H, where the script finds the key.
# The cases M, N, O and P scan copies of J: the script must not say "ok" when git of the host cannot tell it that J is shallow.
# The false key is made at run time and is never in a file of the repo. Run from the repo root:
#   bash tests/ci/secret-scan.test.sh
set -uo pipefail
root=$PWD
status=0
# Below the repo root, because the Docker daemon cannot see each folder of the host (for example /tmp).
work=$(mktemp -d "$root/.secret-scan-test.XXXXXX") || exit 1
trap 'rm -rf "$work"' EXIT
# A stop also runs the EXIT trap, thus it removes the folder.
trap 'exit 143' TERM
trap 'exit 130' INT
export GIT_CONFIG_GLOBAL=$work/gitconfig
git config --file "$GIT_CONFIG_GLOBAL" user.email t@example.com
git config --file "$GIT_CONFIG_GLOBAL" user.name t
key=AKIA$(fold -w1 <<< ABCDEFGHIJKLMNOPQRSTUVWXYZ234567 | shuf | head -16 | tr -d '\n')
key_line="aws_access_key_id = $key"
commits_ok="ok   no secret in the commits of HEAD"
commits_fail="FAIL gitleaks found a secret in the commits of HEAD"
files_ok="ok   no secret in the tracked files"
files_fail="FAIL gitleaks found a secret in the tracked files, or the scan of the files did not work"
git_fail="FAIL gitleaks cannot read the git history: git gave a fatal error"
shallow_fail="FAIL the git clone is shallow: the check cannot check the full git history"
scan_fail="FAIL gitleaks did not complete the scan of the commits of HEAD"
ignore_fail="FAIL a .gitleaksignore file can hide a secret: use tests/deploy/gitleaks.toml"

save() { git add -A && git commit -q -m "$1"; }
# Each change_ID runs in a copy of the clean repo.
change_A() { :; }
change_B() { echo "$key_line" > config.txt && save "a key on a usual line"; }
# The allow comment is in two parts, because this file must not have it.
change_C() { echo "$key_line # gitleaks"":allow" > config.txt && save "a key on a line with the allow comment"; }
change_D() { change_B && git rm -q config.txt && echo '*.txt -diff' > .gitattributes && save "remove the key, add an attribute"; }
change_E() { echo "# no finding" > .gitleaksignore && save "an ignore file"; }
change_F() { change_C && git rm -q config.txt && save "remove the key with the allow comment"; }
change_G() { change_B && git rm -q config.txt && echo '*.txt binary' > .gitattributes && save "remove the key, add binary"; }
change_H() { change_B && git rm -q config.txt && save "remove the key"; }
change_L() { echo '[' > tests/deploy/gitleaks.toml; }

# scan_ ID WANT LINE...: scan the repo ID of the temporary folder. The scan must exit WANT and print only the LINEs.
# The output of a failed case stays in the temporary folder, because it can show the key or a file name.
scan_() {
  local id=$1 want=$2 repo=$work/$1 out=$work/$1.out got bad=""
  shift 2
  printf '%s\n' "$@" > "$work/$id.want"
  (cd "$repo" && bash "$root/tests/ci/secret-scan.sh") > "$out" 2>&1; got=$?
  [ "$got" = "$want" ] || bad+=" [exit $got, not $want]"
  cmp -s "$out" "$work/$id.want" || bad+=" [the status lines are different]"
  ! grep -qF "$key" "$out" || bad+=" [the output shows the key]"
  if [ -z "$bad" ]; then echo "ok   case $id (exit $got)"; else echo "FAIL case $id:$bad"; status=1; fi
}
# case_ ID WANT LINE...: change a copy of the clean repo and scan it.
case_() {
  cp -R "$work/clean" "$work/$1" && (cd "$work/$1" && "change_$1") ||
    { echo "FAIL case $1: the change did not work"; status=1; }
  scan_ "$@"
}

git init -q "$work/clean" && mkdir -p "$work/clean/tests/deploy" &&
  cp "$root/tests/deploy/gitleaks.toml" "$work/clean/tests/deploy/" && (cd "$work/clean" && save "first") || exit 1
case_ A 0 "$commits_ok" "$files_ok"
case_ B 1 "$commits_fail" "$files_fail"
case_ C 1 "$commits_fail" "$files_fail"
case_ D 1 "$commits_fail" "$files_ok"
case_ E 1 "$ignore_fail"
case_ F 1 "$commits_fail" "$files_ok"
case_ G 1 "$commits_fail" "$files_ok"
case_ H 1 "$commits_fail" "$files_ok"
git -C "$work/H" worktree add -q --detach "$work/I" || exit 1
scan_ I 1 "$git_fail" "$files_ok"
git clone -q --depth 1 "file://$work/H" "$work/J" || exit 1
scan_ J 1 "$shallow_fail" "$files_ok"
# K: a full, stand-alone clone of a clean repo with two commits.
(cd "$work/clean" && echo text > file.txt && save "second") && git clone -q "file://$work/clean" "$work/K" || exit 1
scan_ K 0 "$commits_ok" "$files_ok"
case_ L 1 "$scan_fail" "$files_fail"
for id in M N O; do cp -R "$work/J" "$work/$id" || exit 1; done
# M: git cannot read the file that makes J shallow, and answers "false". A root user can read each file, thus M is not possible.
chmod 000 "$work/M/.git/shallow"
if [ -r "$work/M/.git/shallow" ]; then echo "skip case M: this user can read a file with the mode 000"
else scan_ M 1 "$scan_fail" "$files_ok"; fi
# N: git gives an error and no answer, because the global git config is not valid. Thus git also cannot list the files.
echo '[' > "$work/bad-gitconfig"
GIT_CONFIG_GLOBAL=$work/bad-gitconfig scan_ N 1 "$scan_fail" "$files_fail"
# O: GIT_DIR points to a full clone, but gitleaks scans the shallow clone.
GIT_DIR=$work/K/.git scan_ O 1 "$shallow_fail" "$files_ok"
# P: the shallow clone is below the full clone K, and git cannot read its HEAD. Thus git examines K, but gitleaks scans P.
cp -R "$work/J" "$work/K/P" && chmod 000 "$work/K/P/.git/HEAD" || exit 1
if [ -r "$work/K/P/.git/HEAD" ]; then echo "skip case P: this user can read a file with the mode 000"
else scan_ K/P 1 "$scan_fail" "$files_fail"; fi
exit $status
