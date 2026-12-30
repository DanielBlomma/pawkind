#!/usr/bin/env bash
# B-25 criterion 4 and B-81 criterion 3: no secret in the git history, in the work tree (tracked files and untracked files that git does
# not ignore), in the workflows, and in the given log files. Run from the repo root:
#   bash tests/deploy/k4-secrets.sh [LOG_DIR]
# It never prints a secret: gitleaks redacts, and the other checks print only counts and names.
set -uo pipefail
status=0
fail() { echo "FAIL $1"; status=1; }
image=zricethezav/gitleaks:v8.30.1
# box ARGS...: one container with a unique name. SCAN_NAME changes the start of the name. --quiet: no download messages.
box() { docker run --rm --quiet --name "${SCAN_NAME:-secret-scan}-$$-$RANDOM$RANDOM" -v "$PWD:/repo:ro" "$@"; }
# The options of each scan. Only the rules file can allow a value: a comment in a scanned file cannot.
opts=(--config /repo/tests/deploy/gitleaks.toml --ignore-gitleaks-allow --redact --no-banner --log-level warn)
# gitleaks ARGS...: the repo is /repo (the history and the config).
gitleaks() { box -i "$image" "$@" "${opts[@]}"; }
# gitleaks on a tar stream from stdin. The Docker daemon cannot see each folder of the host (for example /tmp).
gitleaks_tar() { box -i --entrypoint sh "$image" -c "mkdir /scan && tar -xf - -C /scan && gitleaks dir /scan ${opts[*]}"; }
# clean COMMAND: a scan passes only with exit 0 and no output. The output can hold private text, thus it is not printed.
clean() { local out; out=$("$@" 2>&1) && [ -z "$out" ]; }

# The work tree: the tracked files and the untracked files that git does not ignore.
files() { git ls-files -co --exclude-standard -z; }
# shellcheck disable=SC2329 # history, tree and logs are called as $source below.
history() { cat -- "$history_file"; }
# unread SOURCE: SOURCE is the history and git log could not read it.
unread() { [ "$1" = history ] && [ "$history_rc" != 0 ]; }
# shellcheck disable=SC2329
tree() {
  local file plain=()
  while IFS= read -r -d '' file; do
    # A link can point outside the repo, thus only its own text is a part of the work tree.
    if [ -L "$file" ]; then readlink -- "$file"; elif [ -f "$file" ]; then plain+=("$file"); fi
  done < <(files)
  printf '%s\0' "${plain[@]}" | xargs -0 cat -- 2> /dev/null
}
# shellcheck disable=SC2329
logs() { find "$LOG_DIR" -type f -exec cat {} +; }
LOG_DIR=${1:-}

# B-178: a shallow clone has only the newest commits, thus a scan of its history proves nothing. The check fails once here,
# and the history checks of steps 1, 2 and 3 do not run. When git gives an error, they run and report the failure.
shallow=$(git rev-parse --is-shallow-repository 2> /dev/null)
[ "$shallow" != true ] || fail "the git clone is shallow: the check cannot check the full git history"

# gitleaks reads the file .gitleaksignore of the folder that it scans, and hides the findings in it.
for dir in . ${LOG_DIR:+"$LOG_DIR"}; do
  if [ -e "$dir/.gitleaksignore" ] || [ -L "$dir/.gitleaksignore" ]; then
    fail "a .gitleaksignore file can hide a secret: use tests/deploy/gitleaks.toml"; exit 1; fi
done

# object ID: the text of a tag, with the object that it points to, or of a file or a folder that is not in a commit.
object() {
  local id type
  type=$(git cat-file -t "$1") || return 1
  case $type in
    tag) git cat-file tag "$1" && echo && id=$(git cat-file tag "$1" | sed -n '1s/^object //p') && object "$id";;
    blob) git cat-file blob "$1" && echo;;
    tree) git ls-tree -r "$1" | while read -r _ type id _; do [ "$type" != blob ] || object "$id" || exit 1; done;;
  esac
}
# outside: the text of the refs that git log does not show: the annotated tags, and the files that only a tag holds.
outside() {
  local ids id
  ids=$(git for-each-ref --format='%(objectname)' | sort -u) || return 1
  for id in $ids; do object "$id" || return 1; done
}
# shellcheck disable=SC2329 # clean calls these two.
scan_messages() { { git log --all --format=%B && outside; } 2> /dev/null | gitleaks stdin; }
# shellcheck disable=SC2329
scan_tree() { files | tar --null --ignore-failed-read -T - -cf - 2> /dev/null | gitleaks_tar; }

# 1. gitleaks (keys, tokens, private keys, passwords) on each commit of all refs, on the messages and on the work tree.
# --diff-merges=first-parent (also below): the scan includes the changes that only a merge commit adds.
# --text (also below): a git attribute cannot hide the changes of a file.
# gitleaks exits 0 also when git cannot read the history (for example in a linked worktree, where .git points outside
# /repo). Thus a pass needs exit 0 and no output. The git error can hold private text, thus only fixed text is printed.
if [ "$shallow" != true ]; then
  out=$(gitleaks git /repo --log-opts="--all --text --diff-merges=first-parent" 2>&1 < /dev/null); rc=$?
  if grep -q 'fatal: ' <<< "$out"; then fail "gitleaks cannot read the git history: git gave a fatal error"
  elif [ "$rc" = 0 ] && [ -z "$out" ]; then echo "ok   gitleaks: no secret in the commits of all branches"
  elif [ "$rc" = 1 ] && grep -q 'leaks found' <<< "$out"; then fail "gitleaks found a secret in the history"
  else fail "gitleaks did not complete the scan of the history (exit $rc)"; fi
  if clean scan_messages; then echo "ok   gitleaks: no secret in the commit and tag messages"
  else fail "gitleaks found a secret in the commit and tag messages, or the scan did not complete"; fi
fi
if clean scan_tree; then echo "ok   gitleaks: no secret in the work tree"
else fail "gitleaks found a secret in the work tree, or the scan did not complete"; fi

# 2. secrets SOURCE: the real secrets of the environment, compared as fixed strings in SOURCE (history or tree).
secrets() {
  local source=$1 name hits
  if unread "$source"; then fail "secrets in the history: git log cannot read the git history"; return; fi
  for name in KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY; do
    [ -n "${!name:-}" ] || { echo "skip $name: not in the environment"; continue; }
    hits=$(grep -acFf <(printf '%s\n' "${!name}") < <($source))
    if [ "$hits" = 0 ]; then echo "ok   $name: 0 hits in the $source"; else fail "$name: $hits hits in the $source"; fi
  done
}

# 3. urls SOURCE: database URLs with a password in SOURCE (history, tree or logs), with all of the URL after the "@".
# Each URL starts a new line, thus one match holds one URL, also when a password holds a scheme. Only the throwaway CI
# password and placeholders are allowed with any rest. The password of tests/ci/db-backup-restore.sh is allowed only on
# its own PostgreSQL on 127.0.0.1, with no option that can change the host.
url_start='postgres(ql)?(\+[a-z0-9]+)?://[^:/@ "]+:[^@ "]+@'
known='postgresql\+psycopg://(pawkind:pawkind-ci|USER:PASSWORD|\$\{POSTGRES_USER\}:\$\{POSTGRES_PASSWORD\})@.*'
known+='|postgresql\+psycopg://pawkind:dbcheck@127\.0\.0\.1(:([0-9]+|\$port))?(/(source|restored))?'
urls() {
  local source=$1 bad
  if unread "$source"; then fail "database URLs in the history: git log cannot read the git history"; return; fi
  bad=$($source | sed -E "s#$url_start#\\n&#g" | grep -aoE "$url_start"'[^[:space:]"]*' | sort -u | grep -vxEc "$known")
  if [ "$bad" = 0 ]; then echo "ok   database URLs in the $source: only the CI, local backup and placeholder passwords"
  else fail "database URLs in the $source: $bad with an unknown password"; fi
}

# The git history of all branches goes to a private file (mktemp) after step 1, and the file is removed before the work
# tree checks. Thus no scan reads the file as a part of the work tree. A file keeps each byte (bash removes NUL bytes).
# It also has the text of "outside". The "@@ " hunk headers are removed: git cuts their function context, which can cut a URL. history_rc is the status of
# the full pipeline (pipefail), also of mktemp. No diagnostic is printed, because the git error can hold private text.
history_file=""
trap 'rm -f -- "$history_file"' EXIT
if [ "$shallow" != true ]; then
  history_file=$(mktemp 2> /dev/null) && {
    git log --all --text --diff-merges=first-parent -p --no-color --no-ext-diff | sed '/^@@ /d' && outside
  } 2> /dev/null > "$history_file"
  history_rc=$?
  secrets history
  urls history
  rm -f -- "$history_file"
fi
secrets tree
urls tree
[ -z "$LOG_DIR" ] || urls logs

# 4. The workflows use no repo secret and do not print the environment. Only the result is printed.
if grep -qE 'secrets\.|printenv|set -x|^\s*env\s*$' .github/workflows/*.yml; then
  fail "a workflow reads a secret or prints the environment"
else echo "ok   workflows: no secrets.*, no printenv, no set -x"; fi

# 6. B-81: the model key goes to Cloud Run only from the Secret Manager secret gemini-api-key, never as a value.
# The provider is Gemini (#2910), so the deploy gives no OpenAI key.
key_lines=$(grep -c 'GEMINI_API_KEY' .github/workflows/deploy.yml)
from_secret=$(grep -c 'GEMINI_API_KEY=gemini-api-key:latest' .github/workflows/deploy.yml)
openai_lines=$(grep -c 'OPENAI_API_KEY' .github/workflows/deploy.yml)
if [ "$key_lines" -ge 1 ] && [ "$key_lines" = "$from_secret" ] && [ "$openai_lines" = 0 ]; then
  echo "ok   deploy: GEMINI_API_KEY comes only from the secret gemini-api-key"
else fail "deploy: GEMINI_API_KEY in $key_lines lines ($from_secret from gemini-api-key), OPENAI_API_KEY in $openai_lines"; fi

# 5. Optional: the log files of runs (for example of act or of the deploy steps).
if [ -n "${1:-}" ]; then
  # B-81: an empty folder or an empty log proves nothing.
  full=$(find "$1" -type f -size +0 | wc -l); empty=$(find "$1" -type f -size 0 | wc -l)
  if [ "$full" -ge 1 ] && [ "$empty" = 0 ]; then echo "ok   logs: $full files with content in $1"
  else fail "logs: $full files with content and $empty empty files in $1"; fi
  # shellcheck disable=SC2329
  scan_logs() { tar -C "$LOG_DIR" -cf - . | gitleaks_tar; }
  if clean scan_logs; then echo "ok   gitleaks: no secret in $1"
  else fail "gitleaks found a secret in $1, or the scan did not complete"; fi
  for name in KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY; do
    [ -n "${!name:-}" ] || continue
    if grep -rqFf <(printf '%s\n' "${!name}") "$1"; then fail "$name is in $1"; else echo "ok   $name: not in $1"; fi
  done
fi
exit $status
