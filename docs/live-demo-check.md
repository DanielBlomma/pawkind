# The first visit to the live demo after a pause (B-252)

Google Cloud can stop the web app and the API of the live demo when nobody uses them. Then the next visitor waits for
the start. Before B-228, this visitor could see a load error. We measured the
[live demo](https://pawkind-web-k3plsgdxoq-as.a.run.app/en) on 1 January 2027.

**Result:** the three first visits after a pause showed the campaigns and the shelters, with no load error. They took
8.1 to 11.6 seconds. The second visits took 1.0 to 1.2 seconds.

## The measurements

All times are UTC on 1 January 2027. The duration is the time to the last byte of the HTML.

| Measurement | Visit | Time | Page | Pause before | Duration | Result | Counts |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before the test | first | 11:21:18 | `/en` | not known | 10.6 s | 4 campaigns, 4 shelters, no load error | no, the pause is not known |
| Before the test | second | 11:21:29 | `/ms` | none | 1.5 s | 4 campaigns, 4 shelters, no load error | no, the pause is not known |
| 1 | first | 12:06:32 | `/en` | 22 min | 11.6 s | 4 campaigns, 4 shelters, no load error | yes |
| 1 | second | 12:06:43 | `/en` | none | 1.0 s | 4 campaigns, 4 shelters, no load error | for the comparison |
| 2 | first | 12:28:03 | `/ms` | 21 min | 8.1 s | 4 campaigns, 4 shelters, no load error | yes |
| 2 | second | 12:28:11 | `/ms` | none | 1.2 s | 4 campaigns, 4 shelters, no load error | for the comparison |
| 3 | first | 12:49:15 | `/en` | 21 min | 10.5 s | 4 campaigns, 4 shelters, no load error | yes |
| 3 | second | 12:49:26 | `/en` | none | 1.2 s | 4 campaigns, 4 shelters, no load error | for the comparison |

## How we measured

- **Measurements 1 to 3:** the command `infra/record-visit.py` sent one GET for each visit
  ([infra/README.md](../infra/README.md)). It counts the campaign cards and the shelters next to the map, and it looks
  for the load errors that a visitor sees. Each second visit came directly after the first visit, to the same page.
- **Before the test:** two earlier checks, without this command and to two different pages. We counted the same parts in
  their saved HTML. Their times are approximate.
- A pause is a minimum of 20 minutes with no known request to the web app or the API. The
  [Deploy staging runs](https://github.com/DanielBlomma/pawkind/actions/workflows/deploy.yml) show no deploy, no smoke
  check and no daily purge in the pauses.
- A first visit counts when the pause before it is clean, it takes 5 seconds or more, and it takes more than 3 times as
  long as the second visit. Such a slow first visit is a sign of a start.
- The live demo had the version
  [release-20270101-101254](https://github.com/DanielBlomma/pawkind/tree/release-20270101-101254). It contains the
  correction of B-228 ([pull request 87](https://github.com/DanielBlomma/pawkind/pull/87)).

## The limits

- The records have only the duration of the full answer. They do not show the start of a service. A slow first visit can
  include the start of the web app, the start of the API, or the two starts.
- Nobody confirmed if the e-mail alarms of the demo were on. Their checks would open the demo each 5 minutes. A person
  that we do not know could also open the demo in a pause.
- The command reads the HTML. It does not load the photos or run the scripts of the page.
