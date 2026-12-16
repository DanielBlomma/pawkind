# Personas and P0 journeys

This file describes the four users of PawKind and the tasks that they do in the
MVP (P0). The team uses it to design the prototype. The usability tests use it
with [docs/task-scripts.md](task-scripts.md).

- **Source:** the project plan, section 2 (product journeys and example
  journeys), section 3 (essential screens and accessibility), backlog item
  P0-02 and milestone M0.
- **Status:** the personas are planning assumptions, not research results. The
  usability tests (backlog item P0-05) can change them.
- **Screens:** the numbers in brackets, for example [screen 2], are the
  essential screens of the clickable prototype in plan section 3.

## 1. Rules for all personas

1. The app shows the same content and the same functions to each user. Age,
   disability and nationality never decide what the user sees. The app does not
   ask for, keep or infer these categories (memory #2128).
2. Each user can change the language, the contrast, the text size, the
   simplified view and reduced motion at any time [screen 9]. These settings
   are optional choices of the user, not a profile. The app keeps them in
   `localStorage` only (memory #2128).
3. All payments and sponsorships are simulated. The app shows "Simulated" on
   each payment, confirmation and receipt. No user enters real card data
   (memories #2107, #2127 and #2133).
4. Mock images and demo stories show "Demo" (memory #2127).
5. The app never uses the photo score to gate, rank or hide a campaign. The
   photo score is only coaching for the shelter (memory #2131).
6. The P1 items wait until Daniel accepts P0 (memory #2108). P1 items are not
   in the prototype, the MVP or the task scripts.
7. Money shows in Malaysian ringgit (RM), because Malaysia is the first market
   (memories #2105 and #2124).

## 2. Overview

| Persona | Goal | P0 journey | P1 items that wait |
|---|---|---|---|
| [Donor](#3-donor) | Help an animal with a small one-time donation and know where the money goes | Browse or search → campaign page → amount → simulated payment review → simulated receipt; optional follow and account | Recurring sponsorship, curated updates, preference-based matching |
| [Shelter or rescuer](#4-shelter-or-rescuer) | Get funds for a verified need of an animal, with little administration | Account or demo profile → photo and verified facts → AI draft and photo feedback → human approval → publish → progress and updates | Voice capture, multilingual draft review, bulk campaigns |
| [Company sponsor](#5-company-sponsor) | Sponsor campaigns that agree with the company's causes, and show the impact | Sponsor opportunities → choose a campaign or a portfolio → simulated confirmation → impact view | Recurring portfolios, employee matching |
| [Administrator](#6-administrator) | Keep the campaigns honest and the shelters verified | Review the shelter and campaign evidence → approve or reject → audit activity → report suspicious behavior | Advanced moderation workflows |

## 3. Donor

**Who:** a private person who wants to help an animal. The donor uses a mobile
phone, often for a short time. The donor does not need an account.

**Goal:** find a campaign that is relevant, understand its purpose, and give a
one-time donation in a few simple steps.

**What the donor needs to trust the app:**

- The funding target in RM, the care purpose, the source of verification and
  the current progress, before the donation.
- The amount and the recipient again, before the confirmation.
- A clear statement that the payment is simulated.

### P0 journey

1. The donor opens the app and browses or searches the campaigns. Filters help
   the donor to find a cause, for example medical care [screen 1].
2. The donor opens a campaign. The page shows the animal, the funding target
   in RM, the care purpose, the source of verification and the current
   progress [screen 2].
3. The donor selects or types an amount, for example RM 20 [screen 3].
4. The donor reviews the amount and the recipient. The page says that the
   payment is simulated and that no money moves [screen 3].
5. The donor confirms the simulated payment. The donor can go back and
   correct the amount before the confirmation [screen 3].
6. The donor gets a receipt marked "Simulated" [screen 4].
7. Optional: the donor follows the campaign or makes an account [screen 4].
   The donation does not need an account.

### P1 items that wait

- Recurring sponsorship.
- Curated updates.
- Preference-based matching.

## 4. Shelter or rescuer

**Who:** a staff member or a volunteer of an animal shelter, or an independent
rescuer. The person knows the animals well, but has little time and does not
need technical knowledge.

**Goal:** make a correct campaign for a verified need quickly, and show the
progress to the donors.

**What the shelter needs to trust the app:**

- The AI draft contains only the facts that the shelter entered (memory #2132).
- The shelter can edit each part of the draft, and nothing is public before
  the shelter approves it.
- The photo feedback is advice, not a gate.

### P0 journey

1. The shelter makes an account, or opens a demo profile [screen 5].
2. The shelter starts a new campaign in 3 steps [screen 5]:
   1. It uploads its own photo of the animal.
   2. It enters the verified facts about the animal and the need, and the
      funding target in RM.
   3. It adds the evidence for the need, for example a vet estimate.
3. The app gives an editable draft and a small number of photo
   recommendations [screen 6]. The draft shows the source fact for each
   statement.
4. The shelter corrects the draft and the photo, if necessary [screen 6].
5. The shelter approves the draft and publishes the campaign [screen 6].
6. The shelter sees the progress. The progress comes from recorded (simulated)
   donations, not from generated claims [screen 7].
7. The shelter writes a progress update. The update is public only after the
   shelter approves it [screen 7].

### P1 items that wait

- Voice capture (a voice description of the animal). In P0 the shelter types
  the facts.
- Multilingual draft review.
- Bulk campaigns.

## 5. Company sponsor

**Who:** a person at a company who manages donations or corporate social
responsibility. The sponsor uses a desktop computer or a mobile phone, and
must report the result to the company.

**Goal:** select campaigns that agree with the causes of the company, sponsor
them, and see what the money did.

**What the sponsor needs to trust the app:**

- A clear explanation of the allocation: which campaigns get the money and why.
- The difference between verified impact and illustrative impact. The sponsor
  dashboard does not imply real-world impact until verified data exists.

### P0 journey

1. The sponsor opens the sponsor opportunities and selects the relevant
   categories, for example medical care [screen 8].
2. The app shows all eligible campaigns that agree with the categories, and
   explains why each campaign shows (rules-based matching).
3. The sponsor chooses one campaign or a portfolio of campaigns, and an amount
   in RM [screen 8].
4. The sponsor reviews the allocation and confirms. The confirmation is marked
   "Simulated" [screen 8].
5. The sponsor opens the impact view. It shows the allocation and the progress.
   Each value that is not verified is marked "Illustrative" [screen 8].

### P1 items that wait

- Recurring portfolios (recurring sponsorship).
- Employee matching.

## 6. Administrator

**Who:** a moderator of the PawKind team. The administrator uses a desktop
computer.

**Goal:** make sure that each public shelter and campaign has evidence, and
find abuse early.

**What the administrator needs:**

- The evidence of the shelter and the campaign in one place.
- An audit record of each approval, rejection and change.
- A human decision. The app never rejects a campaign automatically
  (memory #2107).

### P0 journey

1. The administrator opens the review queue of new shelters and campaigns.
2. The administrator reviews the evidence of the shelter or the campaign.
3. The administrator approves or rejects, and writes the reason.
4. The administrator reads the audit activity of a shelter or a campaign.
5. The administrator reports suspicious behavior, for example a duplicate
   campaign or a photo that is not the shelter's own photo.

The plan has no essential prototype screen for the administrator, and no task
script for the usability tests (backlog item P0-02 asks for three primary
journeys).

### P1 items that wait

- Advanced moderation workflows.
