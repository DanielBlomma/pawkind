#!/usr/bin/env bash
# B-136: the e-mail alarms of the live demo (docs/deploy.md, step 14). Daniel runs it with his own Google login:
#   PROJECT_ID=... BILLING_ACCOUNT=... ALERT_EMAIL=... bash infra/monitoring.sh setup
#   PROJECT_ID=... bash infra/monitoring.sh drill        # one test alarm, and the demo does not change
#   PROJECT_ID=... bash infra/monitoring.sh drill-stop
#   PROJECT_ID=... BILLING_ACCOUNT=... bash infra/monitoring.sh remove
# setup makes one e-mail channel, one check of GET /health of the API, one check of the English browse page and one
# alarm for each check. It connects the budget of step 3 to the channel. It makes no budget.
# The script finds its own parts with the label pawkind_monitoring. Thus a second run makes no duplicate.
# An error stops the script with one line that starts with FAIL. This line shows no e-mail address and no id of Daniel.
set -euo pipefail
region=asia-southeast1
# The budget e-mail of Google shows this name. The maximum is 60 characters.
budget_name="PawKind demo cost alarm (help: docs/deploy.md, step 14)"
help_url="https://github.com/DanielBlomma/pawkind/blob/main/docs/deploy.md#14-the-e-mail-alarms-of-the-demo"

fail() { echo "FAIL $1" >&2; exit 1; }
# need NAME...: each environment variable has a value.
need() { for name in "$@"; do [ -n "${!name:-}" ] || fail "$name is not set. See docs/deploy.md, step 14."; done; }

# google STEP ARGUMENT...: run gcloud. When it fails, show the step and the first line of the error of Google.
google() {
  local step=$1 line
  shift
  gcloud "$@" < /dev/null 2> "$errors" && return
  line=$(grep -m 1 ERROR "$errors" | sed -E 's/[^][ ()"<>:,]+@[^][ ()"<>:,]+/EMAIL/g') || line="gcloud gave no error text"
  line=${line//"$PROJECT_ID"/PROJECT_ID}
  fail "could not $step: ${line//"${BILLING_ACCOUNT:-BILLING_ACCOUNT}"/BILLING_ACCOUNT}"
}

# parts KIND PART: the full names of the resources with the label PART. KIND is channels, uptime or policies.
parts() {
  local list=(monitoring "$1" list)
  case $1 in
    channels) list=(beta monitoring channels list) ;;
    uptime) list=(monitoring uptime list-configs) ;;
  esac
  google "read the list of $1" "${list[@]}" --filter="userLabels.pawkind_monitoring=\"$2\"" --format='value(name)'
}
# part KIND PART: the same, but max one name. Bash does not use "set -e" inside $(...), thus "|| exit 1" stops there.
part() {
  local names
  names=$(parts "$1" "$2") || exit 1
  [[ "$names" != *$'\n'* ]] || fail "more than one of $1 has the label $2. Run remove, and then setup."
  echo "$names"
}

service_url() { google "find the address of $1" run services describe "$1" --region="$region" --format='value(status.url)'; }

# save_check PART TITLE URL MATCHER_TYPE MATCHER: make a check, or keep the one that exists. It writes the id of the check.
# Google sends a request from each of the 3 regions each 5 minutes.
# "uptime update" of gcloud 596 deletes the label of the check when the label does not change. Thus the script never
# updates a check. After a change of the settings below, run remove, and then setup.
save_check() {
  local name host path old_host
  host=${3#https://} && path=/${host#*/} && host=${host%%/*}
  name=$(part uptime "$1") || exit 1
  if [ -z "$name" ]; then
    name=$(google "make the check $1" monitoring uptime create "$2" --resource-type=uptime-url \
      --resource-labels="host=$host,project_id=$PROJECT_ID" --protocol=https --path="$path" --validate-ssl=true \
      --matcher-type="$4" --matcher-content="$5" --period=5 --timeout=60 --regions=asia-pacific,europe,usa-oregon \
      --user-labels="pawkind_monitoring=$1" --format='value(name)') || exit 1
  else
    old_host=$(google "read the check $1" monitoring uptime describe "$name" \
      --format='value(monitoredResource.labels.host)') || exit 1
    [ "$old_host" = "$host" ] || fail "the check $1 has the old address $old_host. Run remove, and then setup."
  fi
  echo "${name##*/}"
}

# save_alarm PART CHECK_ID CHANNEL SUBJECT < TEXT: make or update the alarm of a check.
# The alarm starts when the newest result of more than 1 region is a failure for 360 seconds. This is longer than the
# 5 minutes between two requests of a region. Thus one failed request or one slow start sends no e-mail.
# alignmentPeriod: a result counts for 360 seconds. When a later result is absent, an old failure thus cannot start the
# alarm alone. With only 300 seconds, a result that comes some seconds late would start the 360 seconds again.
save_alarm() {
  local name file="$work/$1.yaml"
  cat > "$file" << YAML
displayName: "$4"
userLabels: {pawkind_monitoring: $1}
notificationChannels: ["$3"]
combiner: OR
conditions:
  - displayName: "$4"
    conditionThreshold:
      filter: metric.type="monitoring.googleapis.com/uptime_check/check_passed" AND metric.label.check_id="$2" AND resource.type="uptime_url"
      aggregations:
        - alignmentPeriod: 360s
          perSeriesAligner: ALIGN_NEXT_OLDER
          crossSeriesReducer: REDUCE_COUNT_FALSE
          groupByFields: ["resource.label.*"]
      comparison: COMPARISON_GT
      thresholdValue: 1
      duration: 360s
      trigger: {count: 1}
      evaluationMissingData: EVALUATION_MISSING_DATA_INACTIVE
alertStrategy: {autoClose: 1800s}
documentation:
  mimeType: text/markdown
  subject: "$4"
  content: |
$(sed 's/^/    /')
YAML
  name=$(part policies "$1")
  if [ -z "$name" ]; then
    google "make the alarm $1" monitoring policies create --policy-from-file="$file" > /dev/null
  else
    google "update the alarm $1" monitoring policies update "$name" --policy-from-file="$file" > /dev/null
  fi
}

# health_text URL: the text of the API alarm. The drill shows the same text.
health_text() {
  cat << TEXT
**What failed:** The API of the PawKind demo gives no correct answer. Checks from 2 or more regions failed again and again for approximately 6 minutes.

**The address that failed:** $1

**Do this first:** Open the address in your browser.

- If you see {"status":"ok"}, the API works again. You do not have to do more.
- If you see a different text or no page, send this e-mail to the factory. Ask the factory to repair the API of the demo.

Help: $help_url
TEXT
}
browse_text() {
  cat << TEXT
**What failed:** The English browse page of the PawKind demo does not open, or it shows no campaign. Checks from 2 or more regions failed again and again for approximately 6 minutes.

**The address that failed:** $1

**Do this first:** Open the address in your browser.

- If you see the campaigns, the page works again. You do not have to do more.
- If you see no campaign or no page, send this e-mail to the factory. Ask the factory to repair the browse page of the demo.
- If you stopped the database, this alarm is correct. Start the database again when you want the demo to work.

Help: $help_url
TEXT
}

# budgets: each budget as NAME|PROJECTS|CHANNELS. A comma divides the projects and the channels.
budgets() {
  google "read the budgets" billing budgets list --billing-account="$BILLING_ACCOUNT" --format='csv[no-heading,separator="|"](
    name,budgetFilter.projects.list(separator=","),notificationsRule.monitoringNotificationChannels.list(separator=","))'
}

project_number() { google "read the project" projects describe "$PROJECT_ID" --format='value(projectNumber)'; }
# other_channels CHANNELS CHANNEL NUMBER: CHANNELS without CHANNEL. Google can write the project of a channel as its id or
# as its number. A channel of a different project can have the same last part, and it stays.
other_channels() {
  local id=${2##*/} name rest="" IFS=,
  for name in $1; do
    case $name in
      "projects/$PROJECT_ID/notificationChannels/$id" | "projects/$3/notificationChannels/$id") ;;
      *) rest="${rest:+$rest,}$name" ;;
    esac
  done
  echo "$rest"
}

setup() {
  need BILLING_ACCOUNT ALERT_EMAIL
  local number all name projects channels budget="" budget_channels="" channel api web id
  # Read all the values first. Thus an error here changes nothing.
  number=$(project_number)
  all=$(budgets)
  while IFS='|' read -r name projects channels; do
    case $projects in
      "projects/$number" | "projects/$PROJECT_ID") ;;
      *) continue ;;
    esac
    [ -z "$budget" ] || fail "more than one budget has only this project. Keep one budget and delete the others."
    budget=$name budget_channels=$channels
  done <<< "$all"
  [ -n "$budget" ] || fail "no budget has only this project. Do step 3 of docs/deploy.md first."
  api=$(service_url pawkind-api)
  web=$(service_url pawkind-web)
  google "turn on the Monitoring API" services enable monitoring.googleapis.com > /dev/null

  channel=$(part channels channel)
  if [ -z "$channel" ]; then
    channel=$(google "make the e-mail channel" beta monitoring channels create --type=email \
      --display-name="PawKind demo alarms" --channel-labels="email_address=$ALERT_EMAIL" \
      --user-labels=pawkind_monitoring=channel --format='value(name)')
  else
    google "update the e-mail channel" beta monitoring channels update "$channel" \
      --update-channel-labels="email_address=$ALERT_EMAIL" > /dev/null
  fi
  echo "ok   the e-mail channel"

  id=$(save_check health "PawKind demo: the API" "$api/health" contains-string '"status":"ok"')
  health_text "$api/health" | save_alarm health "$id" "$channel" "PawKind demo alarm: the API does not answer"
  echo "ok   the check and the alarm of $api/health"
  # A campaign card, as in infra/smoke-check.sh. The link of Milo's story is there also when the API fails.
  id=$(save_check browse "PawKind demo: the browse page" "$web/en" matches-regex \
    'class="browse-link"[^>]* href="/en/campaigns/[^"]+"')
  browse_text "$web/en" | save_alarm browse "$id" "$channel" "PawKind demo alarm: the browse page shows no campaigns"
  echo "ok   the check and the alarm of $web/en"

  # The budget keeps its other channels.
  budget_channels=$(other_channels "$budget_channels" "$channel" "$number")
  budget_channels="${budget_channels:+$budget_channels,}$channel"
  google "connect the budget to the e-mail channel" billing budgets update "$budget" --display-name="$budget_name" \
    --notifications-rule-monitoring-notification-channels="$budget_channels" > /dev/null
  echo "ok   the budget uses the e-mail channel. Its name is now: $budget_name"
  echo "ok   setup done"
}

# The drill checks an address of the API that does not exist. Only its own check fails, and the demo does not change.
drill() {
  local channel api id
  channel=$(part channels channel)
  [ -n "$channel" ] || fail "there is no e-mail channel. Run setup first."
  api=$(service_url pawkind-api)
  id=$(save_check drill "PawKind demo: DRILL" "$api/monitoring-drill" contains-string '"status":"ok"')
  { echo "**This is a drill.** The demo works. Run the command drill-stop of docs/deploy.md, step 14. A real alarm has this text:"
    echo && health_text "$api/monitoring-drill"; } | save_alarm drill "$id" "$channel" "DRILL: PawKind demo alarm: the API does not answer"
  echo "ok   the drill started. The e-mail comes in approximately 6 to 15 minutes. Then run drill-stop."
}

# delete_parts KIND PART...: delete each resource with one of the labels. No resource is also correct.
delete_parts() {
  local kind=$1 delete=(monitoring "$1" delete) name names
  shift
  [ "$kind" != channels ] || delete=(beta monitoring channels delete)
  for label in "$@"; do
    names=$(parts "$kind" "$label")
    for name in $names; do google "delete $label of $kind" "${delete[@]}" "$name" > /dev/null; done
  done
}
# An alarm uses its check. Thus the alarms go first.
drill_stop() {
  delete_parts policies drill
  delete_parts uptime drill
  echo "ok   the drill is removed"
}

# unlink CHANNEL: remove the channel from each budget that has it. The budget and its other channels stay.
unlink() {
  local number all name projects channels rest
  number=$(project_number)
  all=$(budgets)
  while IFS='|' read -r name projects channels; do
    rest=$(other_channels "$channels" "$1" "$number")
    [ "$rest" != "$channels" ] || continue
    google "remove the e-mail channel from the budget" billing budgets update "$name" \
      --notifications-rule-monitoring-notification-channels="$rest" > /dev/null
  done <<< "$all"
}
remove() {
  need BILLING_ACCOUNT
  local channels channel
  channels=$(parts channels channel)
  for channel in $channels; do unlink "$channel"; done
  delete_parts policies drill health browse
  delete_parts uptime drill health browse
  delete_parts channels channel
  echo "ok   all the monitoring parts of this script and their links to a budget are removed. The budget and its other recipients stay."
}

command=${1:-}
case $command in
  setup | drill | drill-stop | remove) ;;
  *) fail "give one command: setup, drill, drill-stop or remove" ;;
esac
need PROJECT_ID
export CLOUDSDK_CORE_PROJECT="$PROJECT_ID" CLOUDSDK_CORE_DISABLE_PROMPTS=1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
errors="$work/errors"
"${command/-/_}"
