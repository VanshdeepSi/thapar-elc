# Admin and faculty portal UX audit

Reviewed 19 November 2026 on the current working tree. The review used fictional admin and faculty accounts, the local Worker and an isolated PostgreSQL database. It covered 16 role-and-view combinations at 1440 × 900 and 390 × 844, including the dashboard, reviews, openings, people, cycles and records. Priorities reflect the observed consequences for staff. Task frequency still needs validation with centre staff.

## Implementation follow-up

The findings below describe the original screens. The working tree now includes the ten workflow changes, the seven visual changes and the account handoff correction.

| Workflow                      | Implemented behaviour                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin reviews and audit       | The review tab and navigation count submissions across all cycles and refresh after a decision. The phone ledger pairs status and Preview with the proposal title. Audit search covers the full history before pagination and accepts the displayed action labels.                                                                 |
| Cycle and applicant decisions | The confirmation names the cycle and explains the submission consequence. The offer confirmation names the recipient and opening and shows the estimated expiry in IST. Screening stays a single action. Applicant details, answers and actions are available in a phone sheet.                                                    |
| Faculty drafts and navigation | Save draft stays visible on phones. The summary links to each incomplete field and identifies a closed cycle or deadline. The finder indexes dashboard views. Opening details and the editor carry the originating list and filters through the return journey.                                                                    |
| Daily dashboard               | Staff can filter applications needing screening separately from offers awaiting a student. Filtered empty states include a way back to all applications. The phone schedule opens with day agendas, an optional weekly grid and links to Timetable and Meetings. An empty attendance roster explains why logging is disabled.      |
| Visual details and access     | Facilities reserve space for the booking control. Cycle dates stay together and the timeline identifies the next milestone. Phones use a domain select on Teams, a shorter header and six labelled destinations. Accessibility coverage includes WCAG 2.1 A. The README directs faculty access requests to a centre administrator. |

The booking badge and button measured 32px apart at 1440px. On a 390 × 844 phone viewport, the first Preview moved from x=948 to x=281 and ended at y=640, above the dock at y=772. The applicant table fit its 348px container at 390px and its 254px container at 280px. The Save draft button moved from y=2,391 to y=346 and stayed visible at y=89 when scrolling to Description.

The staff shell reuses the existing dock interaction documented in [DESIGN.md](../../DESIGN.md). [21st.dev Dock Tabs](https://21st.dev/community/components/aliimam/dock-tabs/default) informed the active destination treatment. The [React Bits Animated Content](https://reactbits.dev/animations/animated-content) page returned HTTP 403 during implementation. The changes use the portal’s existing native dialogs, links, reduced-motion behaviour and dependency set.

### Verification of the implementation

- The full Playwright run passed all 128 tests in Chromium against a freshly seeded, isolated PostgreSQL database. It included a pending proposal from a previous cycle, navigation count updates after a decision, cancellation of closure and offers, and returning to a filtered list. Portal axe sweeps include WCAG 2.1 A and AA.
- Formatting, frontend and backend TypeScript, the production build and all three Turso SQL tests passed. The build reported a 541.29 kB minified main JavaScript chunk. A separate local libSQL check exercised pagination, a full role-change phrase, the displayed action label and a literal wildcard across 104 events.
- In a 390 × 520 viewport, the sticky save action ended at y=133, the focused description occupied y=177–339 and the dock started at y=448. An additional role walkthrough verified the disabled attendance action before enrollment and its availability after the first student accepted. Physical-device keyboard and screen-reader sessions remain open.

### Doubt desk follow-up

The original support sweep checked long titles in the list. Opening one exposed a separate bug. At a 1920px viewport, a 636px-wide sheet had 2,293px of content width. Focusing Close scrolled it sideways by 1,657px and put the question outside the visible panel.

The list now previews two lines. The opened panel wraps the full title beside Close, shows the question and lets staff resolve it. At viewport widths of 1920, 390 and 280px, the sheet had zero horizontal scroll on opening and its content fit its width. The regression opens maximum-length titles as admin, faculty and student, checks Escape and focus restoration, and submits an answer at 280px. The support tests remove their own question records by ID during teardown. The full browser run passed all 129 tests and left zero questions in the isolated test database.

## Fix first

### 1. Bring the record and its action together on phones · Both roles

On the admin review queue, four summary tiles repeat counts in the status tabs below them. At 390px wide, the first proposal started 853px down the page. Its **Preview** button started 948px from the left edge, inside a 1,040px table with a 348px viewing area. Faculty had the same problem with the applicant name and **Offer** on opposite ends of the row.

Use the counted status tabs as the mobile summary. Give the first visible cell the record name, status and a **Review proposal** or **Review applicant** action that opens the existing detail pattern. Put secondary columns in that view. At 390 × 844, an admin should see the first pending proposal above the bottom dock, and a mentor should be able to open an applicant’s actions while their name is still visible. [Review queue](../../frontend/src/pages/portal/openings/OpeningsReview.tsx) · [Opening ledger](../../frontend/src/pages/portal/openings/OpeningLedger.tsx) · [Applicants](../../frontend/src/pages/portal/openings/OpeningApplicants.tsx)

### 2. Give the review queue one reliable count · Admin

After returning the only pending proposal, the decision receipt appeared and **Awaiting review** fell to **0**. The navigation still said **1 awaiting review**. There is also a scope difference. With one pending proposal from an earlier cycle, a fresh page showed one queue row and no navigation badge. The badge counts the active cycle and the queue includes all cycles.

Make the badge link to the exact set it counts, label the cycle scope, and refresh both counts when a decision succeeds. Check the last-item case and an older-cycle proposal without requiring the admin to reload. [Navigation](../../frontend/src/pages/portal/components/PortalLayout.tsx) · [Review queue](../../frontend/src/pages/portal/openings/OpeningsReview.tsx) · [Count queries](../../backend/src/routes/admin.ts)

### 3. Make older audit events discoverable · Admin

The audit log displayed **100 entries**. Searching the exact name of a known older event returned **No entries**. The server returns its newest 100 events and the page searches that set locally. An admin investigating a past decision can reasonably read the result as evidence that it never happened.

Apply search and action filters before the server limits the results. Add pagination and show the range being viewed. An admin should be able to retrieve an event with more than 100 newer events by searching its exact name. [Audit page](../../frontend/src/pages/portal/people/AuditPage.tsx) · [Audit query](../../backend/src/routes/admin.ts)

### 4. Make programme and applicant decisions explicit · Admin and lead faculty

On **Cycles**, one click on **Close** immediately closed the only active cycle. On an applicant row, one click on **Offer** sent a time-limited offer. In both cases the consequence became clearest after the action.

For a cycle, label the button **Close cycle**, then name the cycle and the effect on proposal submissions before confirming. For an applicant, place **Send 24-hour offer** beside the candidate and opening names, with the expiry visible before sending. Keep routine **Mark screened** available in one step. Verify that cancelling a cycle closure leaves it active and that a mentor can identify the recipient and deadline before sending. [Cycles](../../frontend/src/pages/portal/people/CyclesPage.tsx) · [Applicants](../../frontend/src/pages/portal/openings/OpeningApplicants.tsx)

## Remove friction from daily work

### 5. Take staff to the list they asked for · Both roles

Choosing **My openings** in the keyboard finder landed on **Approved**. The shortcut sends `?tab=mine` and the page reads `?view=mine`. After manually choosing **Mine** and opening a draft, the on-page **← Openings** link also returned to **Approved**. Searching the finder for **Attendance** produced **No pages match** even though Attendance is a dashboard tab.

Use the same destination for the shortcut and the tab. Carry the originating view and filters into the detail page’s return link, with a default for direct visits. Index Attendance, Schedule and Cohort in the finder for eligible roles. Verify the keyboard journey from **My openings** to a draft and back to the same filtered list. [Page finder](../../frontend/src/pages/portal/components/PortalLayout.tsx) · [Openings views](../../frontend/src/pages/portal/openings/OpeningsPage.tsx) · [Detail navigation](../../frontend/src/pages/portal/openings/OpeningPage.tsx)

### 6. Show what a draft still needs before submission · Faculty

A title-only draft saved successfully. **Submit** then asked for a description of at least 40 characters. After editing, saving and submitting again, the next error asked for a department. The mentor had to leave the editor twice to learn two requirements.

Keep partial drafts saveable. Use the existing draft summary to list all outstanding submission requirements and link each to its field. A title-only draft should show both missing items before the first submission attempt, and completing them should clear the list. [Draft editor](../../frontend/src/pages/portal/openings/OpeningEditor.tsx) · [Submission rules](../../backend/src/routes/faculty.ts)

### 7. Show who needs to act next in the pipeline · Both roles

**In screening** included an applicant whose row said **Offer sent** and showed an expiry. That applicant was waiting on the student. Selecting **Ready to certify** showed **0 of 3** followed by **No applications**. Both messages make it harder to tell what needs staff attention.

Separate **Needs screening** from **Awaiting student response** and name the first total **All applications**. Use a filter-specific empty state such as **No applications ready to certify**, with a **Show all** action. Test these labels with an unreviewed applicant, a pending offer and an enrolled student. [Pipeline stages and filters](../../frontend/src/pages/portal/dashboard/PipelineTab.tsx)

### 8. Shorten the path to a meeting · Faculty

On the phone schedule, the weekly grid was 1,178px wide and 1,224px tall. A table repeated the same timetable beneath it. With five seeded blocks, **Schedule meeting** appeared 2,323px down the page.

Put **Meetings** and **Timetable** within reach at the top of Schedule. Use a day-by-day agenda as the initial phone view and offer the weekly grid as an option. A mentor should be able to reach the next scheduled meeting and its controls without traversing the weekly grid. [Schedule layout](../../frontend/src/pages/portal/dashboard/ScheduleTab.tsx) · [Weekly grid](../../frontend/src/pages/portal/dashboard/WeekGrid.tsx)

### 9. Explain when attendance logging becomes available · Faculty

The lab log showed five historical sessions and a disabled **Log session** button. The interface gave no reason. The button became available after the first student accepted an offer on the mentor’s opening.

Once the roster loads, show a short status beside the control, such as **No enrolled students to log attendance for**, with a link to the relevant openings. Check both states by enrolling the first student and reopening Attendance. [Attendance view](../../frontend/src/pages/portal/dashboard/AttendanceTab.tsx) · [Roster eligibility](../../backend/src/routes/portal/attendance.ts)

### 10. Match the portal brand link’s visible and accessible text · Both roles

The header visually separates **ELC** and **Portal**, but its text nodes join as `ELCPortal`. Its accessible name is **ELC Portal dashboard**. Axe flagged the mismatch under WCAG 2.5.3 on both reviewed pages at both widths. Matching these strings helps people activate a link by speaking the words they see.

Add a real space between the words in the link markup. A browser-only trial cleared the finding at both widths. Include the `wcag21a` tag in the portal accessibility checks so this case stays covered. [Brand link](../../frontend/src/pages/portal/components/PortalLayout.tsx) · [Accessibility check](../../frontend/tests/e2e/portal-helpers.ts)

## Visual design improvements

These observations use the desktop and phone captures from the same audit. Start with the first two. One obscures a control during booking and the other puts saving a draft several screens away.

1. **Give badges and buttons separate space.** On the 1440px Facilities page, the green **Bookable** badge covers the left edge of **Book** in each visible row. In the same table, “workstations” breaks mid-word while equipment descriptions have room to wrap. Size the status and action columns to fit their contents and let the equipment column take the remaining width. Check that a visible gap separates the badge and button with the side panel open. [Facilities styles](../../frontend/src/pages/portal/support/support.css)
2. **Put Save draft within reach on a phone.** In the faculty opening editor, the desktop summary places **Save draft** beside the fields. At 390 × 844 the same button starts 2,391px down the page, even when the form is blank. Put a single **Save draft** action in a compact editor bar that stays within reach. Leave the full summary available and check that the bar clears the bottom navigation and the focused field when the keyboard opens. [Editor](../../frontend/src/pages/portal/openings/OpeningEditor.tsx) · [Responsive layout](../../frontend/src/pages/portal/openings/openings.css)
3. **Make dates readable as dates.** In the desktop Cycle ledger, “18 May 2027” wraps onto three lines. The timeline above also displays Start and End before the two earlier deadlines. Give dates enough width to stay together. Order the timeline by actual date and highlight the next milestone so an admin can answer “What closes next?” at a glance. [Cycle layout](../../frontend/src/pages/portal/people/CyclesPage.tsx) · [People styles](../../frontend/src/pages/portal/people/people.css)
4. **Quiet the zero counts.** In the review queue, **Rejected 0** is bright red and **Changes requested 0** is amber when one proposal is actually awaiting review. Render zero values in neutral ink, keep their labels, and use the status colours for counts above zero. Keep each individual record’s status badge explicit. [Review totals](../../frontend/src/pages/portal/openings/OpeningsReview.tsx) · [Shared stats](../../frontend/src/pages/portal/components/PortalShell.tsx)
5. **Simplify the mobile header and bottom navigation.** On Cycles, the title block from roughly y=160 to y=464 contains the count, sheet number, section, role, cycle and action. The bottom bar pairs 10px section numbers with 11px destination names. Keep the page name, active cycle and primary action prominent. Move sheet and role details into secondary context and use the space above each navigation label to make its name easier to read. Preserve all six destinations. [Title block](../../frontend/src/pages/portal/components/PortalShell.tsx) · [Navigation styles](../../frontend/src/pages/portal/portal.css)
6. **Match the filter control to the length of its options.** On Teams, **All** and four long domain names wrap across two rows on desktop and three on mobile. On the phone, the last domain sits behind the dock on initial load. Use a labelled domain select on narrow screens, following the Department filter already used in People. Keep short choices such as All, Present and Absent visible together. [Teams filters](../../frontend/src/pages/portal/programme/TeamsPage.tsx) · [Faculty directory](../../frontend/src/pages/portal/people/FacultyPage.tsx)
7. **Make the preview icon match its destination.** The admin queue uses **Preview ↗** for an action that opens a sheet inside the current page. The same row already links its title to the full record. Use a plain **Preview** button or a side-panel icon and keep the underlined title as the route to the full opening. [Ledger actions](../../frontend/src/pages/portal/openings/OpeningLedger.tsx) · [Preview sheet](../../frontend/src/pages/portal/openings/OpeningPreview.tsx)

## Onboarding handoff

The README directs admins to add faculty in **People**. The current People menu contains **Students** and **Faculty**, and the account-management test identifies the admin API as the supported workflow. Update the onboarding instructions to name the supported process and who handles a faculty-access request. [Account guidance](../../README.md#portal-accounts) · [People tests](../../frontend/tests/e2e/portal-people.spec.ts)

## Patterns to preserve and verification

- Preserve the named decision receipt and field-level validation. Returning a proposal with a short note focused the note field and announced the ten-character minimum. A successful return displayed the proposal title, note and new status together.
- Preserve keyboard access to record details. A faculty member could open an applicant’s answers with Enter, close the sheet with Escape and continue on the same button.
- Targeted axe checks included WCAG 2.0 and 2.1 A and AA tags on the admin review queue and the faculty opening detail at both sizes. The brand-link finding above was the only automated rule violation reported. These were Chromium spot checks. Screen-reader sessions, physical-device testing and moderated staff sessions remain open.
