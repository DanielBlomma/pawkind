# B-123: from a Draft to "Approve and publish"

Daniel reported on 2026-12-22: on staging, he made a new campaign with a new dog photo. It got only to Draft, and he
found no way to publish. Daniel did not say which path he used. This file gives the paths that we tested, the result
of each path, and the probable cause.

## Path 1: the demo shelter ("Try the demo shelter")

Tested on staging (read only: the demo keeps the campaign in the browser tab) and locally, at 390 px.

1. Open For shelters, then push "Try the demo shelter".
2. Push "New campaign". Select a dog photo (a 9 MB JPEG). Push Continue.
3. Type the facts, select Dog, add the vet file. Push Continue, then "Save as draft".
4. The dashboard shows the card "Campaign for Rex" with "Status: Draft" and the link "Edit draft".
5. Push "Edit draft". The editor opens. Push Preview.
6. The preview shows "Approve and publish". Push it.
7. The dashboard shows "Status: Published".

Result: no fault. The flow reaches the preview, "Approve and publish" and Published.

## Path 2: a logged-in shelter that the moderator approved

Tested locally (the e2e specs b22/flow, b19/drafts, b64t/k2, and b13-flow pass).

1. Sign up a new shelter. The moderator approves it. Log in.
2. Push "New campaign", do the 3 steps, push "Save as draft". The editor opens.
3. Push Preview, then "Approve and publish".
4. The dashboard shows "Status: In review".

Result: no fault.

## Path 3: a logged-in shelter that waits for review (the fault)

Tested locally, at 375 px.

1. Sign up a new shelter. The dashboard shows "Status: Waiting for review".
2. Push "New campaign", do the 3 steps, push "Save as draft".
3. The dashboard shows the card with "Status: Draft", the text "Only your shelter can see it." and a small text
   link "Edit draft" below the photo.
4. Push "Edit draft", then Preview.
5. The preview has no "Approve and publish" button. It has only "Back to edit" and the review status.

Result: the flow stops at Draft. This is the rule of #2595: a shelter that waits for review cannot publish. But
staging has no moderator account (#3112). Thus a new shelter that signs up on staging can never be approved, and it
can never publish.

## Probable cause (not confirmed by Daniel)

The probable cause is path 3: Daniel signed up a new shelter on staging, and nobody can approve it there. The Draft
card and the editor did not tell him that he can publish only after the approval. Also, "Edit draft" was a small text
link, so the next step was not easy to see.

## The fix

- The Draft card and the editor of a shelter that waits for review show: "You can publish it when your shelter is
  approved." (en and ms). The preview keeps its text of #3076.
- "Edit draft" on a Draft card is now a button, with the same style as "Write update".
- The rule of #2595 does not change: a shelter that waits for review gets no "Approve and publish" button.
