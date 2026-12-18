# Results template for a usability round

Copy this file for each round, for example to
`docs/usability/results-round-1.md`. Fill it in during and after the sessions
of the [moderator guide](moderator-guide.md). The copy goes into the public
repo, thus it contains only anonymous findings.

**Rules for the data**

- Use only the codes P1 to P8. Never write a name, contact details or a quote
  without consent.
- Never record a disability, an age, an age group, a nationality or an ethnic
  origin (memory #2128). Also do not guess them.
- The setup describes the tools and the settings, not the person. For example:
  "iPhone, Safari, VoiceOver, ms" or "Windows, Firefox, 200% zoom, en".
- Use a quote only when the person accepted the quote item of the consent form.

## 1. The round

| Field | Value |
|---|---|
| Round | 1 |
| Dates of the sessions | |
| Version of the prototype (commit or date) | |
| Facilitator | Daniel |
| Sample size: test persons who took part | n = |
| Test persons who stopped before the end | |

The sample is small and is not statistically representative.

## 2. Task completion

Write one row for each test person and each task or scenario that the person
did. Use one of these results:

- **Done**: completed without help.
- **Help**: completed, but only after help from the facilitator.
- **Not done**: not completed, or the person stopped.

| Code | Task or scenario | Setup | Result | Number of helps | Time (min) | Notes |
|---|---|---|---|---|---|---|
| P1 | TS-1 | | | | | |
| P1 | TS-2 | | | | | |
| P1 | TS-3 | | | | | |
| P2 | TS-1 | | | | | |
| P2 | TS-2 | | | | | |
| P2 | TS-3 | | | | | |
| P3 | TS-1 | | | | | |
| P3 | TS-2 | | | | | |
| P3 | TS-3 | | | | | |
| P4 | TS-1 | | | | | |
| P4 | TS-2 | | | | | |
| P4 | TS-3 | | | | | |
| P5 | TS-1 | | | | | |
| P5 | TS-2 | | | | | |
| P5 | TS-3 | | | | | |
| P6 | TS-1 | | | | | |
| P6 | TS-2 | | | | | |
| P6 | TS-3 | | | | | |
| P7 | TS-1 | | | | | |
| P7 | TS-2 | | | | | |
| P7 | TS-3 | | | | | |
| P8 | TS-1 | | | | | |
| P8 | TS-2 | | | | | |
| P8 | TS-3 | | | | | |

Add a row for each accessibility scenario (A-1 to A-9) that a person did, for
example "P3 | A-3 (TS-1)".

## 3. Completion rate per task

The completion rate is the number of "Done" results, divided by the number of
persons who did the task. The target is 80% or more for each core task.

| Task | Persons who did the task | Done | Help | Not done | Completion rate without help | Target met (Yes or No) |
|---|---|---|---|---|---|---|
| TS-1 Donor | | | | | % | |
| TS-2 Shelter | | | | | % | |
| TS-3 Sponsor | | | | | % | |

## 4. Barriers

A barrier is a problem in the prototype that stops, slows or confuses a test
person. Write one row for each barrier. When more persons have the same
barrier, use one row and write all the codes.

| ID | Task or scenario | Screen or step | Setup | What happened | Codes | Severity | Proposed fix | Status |
|---|---|---|---|---|---|---|---|---|
| B1 | | | | | | | | Open |
| B2 | | | | | | | | Open |
| B3 | | | | | | | | Open |

### The severity scale

Give each barrier one of three levels. Rate it from its effect on the person
who had the most difficulty. Use the higher level when you cannot decide.

| Level | Meaning | Example | What the team does |
|---|---|---|---|
| **Blocker** | The person cannot complete the task without help, or cannot continue with their own assistive technology or settings. | The screen reader does not read the confirm button, so the person cannot confirm the donation. | Correct it before the next round. Correct each accessibility blocker, also when the completion rate is high. |
| **Serious** | The person completes the task, but only after a large delay, a wrong path or an error that they correct with difficulty. Or the person has a wrong idea of an important fact, for example that a payment is real. | The person looks for the amount field for more than 1 minute. | Correct it before the release, or explain why not. |
| **Minor** | The person continues alone, but the step is slower or less clear than necessary. | The person reads a label two times before they push the button. | Correct it when there is time. |

Move a barrier one level up when many persons have it, or when it occurs at
each visit of the same step.

## 5. Summary

| Field | Value |
|---|---|
| Number of barriers: blocker | |
| Number of barriers: serious | |
| Number of barriers: minor | |
| The most important findings (3 to 5 lines) | |
| Changes to the design for the next round | |
