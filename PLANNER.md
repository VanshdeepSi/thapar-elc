# Planning and delivery guide

Use this workflow for changes to [MicrosoftStudentChapter/elc](https://github.com/MicrosoftStudentChapter/elc).
[DESIGN.md](DESIGN.md) defines the UI direction; [AGENTS.md](AGENTS.md) defines implementation and
verification rules. Plans should lead to working, checked changes and stay current as evidence changes.

## Workflow for each change

1. **Understand the outcome.** State the user problem, affected routes and observable acceptance
   criteria. Read the relevant code, existing tests and current working-tree changes.
2. **Bound the work.** Identify files, shared styles/components, data sources and dependencies.
   Record uncertainties; proceed with reasonable reversible decisions and seek missing information
   only when it materially blocks correct implementation.
3. **Design the behaviour.** When building or substantially rebuilding a UI component, consult both
   [21st.dev](https://21st.dev) and [React Bits](https://reactbits.dev). Record the selected reference
   and how it fits the ELC design, or why no suitable example is available. Reuse the existing page
   patterns and tokens. Include mobile, keyboard,
   reduced-motion, empty, invalid and failure states where relevant. Account for direct links,
   reloads and browsing context when changing routes or filters.
4. **Implement in coherent steps.** Keep each step reviewable. Update the plan when a discovery
   changes scope; preserve unrelated work and avoid speculative additions.
5. **Verify and repair.** Run the closest existing tests while iterating, fix root causes, then run
   the required checks for the final change. Use the commands and suite map in `AGENTS.md`.
6. **Review and document.** Inspect the diff and relevant rendered UI. Update durable guidance and
   report the result with evidence, including any failed or unrun checks.

For a small change, a short working plan is enough. For multi-step work, maintain a focused task
record, such as `docs/plans/<task>.md`, using the template below. Create records when they help;
do not create an empty plan for every edit. Keep this guide reusable rather than filling it with
an unbounded history of tasks.

## Task plan template

```md
# <Task title>

Status: planned | in progress | blocked | complete

## Outcome and scope

- User-visible result:
- Included routes/behaviours:
- Acceptance criteria:
- Relevant existing work to preserve:

## Implementation steps

- [ ] Inspect relevant source, design rules and tests.
- [ ] For UI components, consult 21st.dev and reactbits.dev and record the reference or fallback.
- [ ] Implement <specific change and affected files>.
- [ ] Verify <relevant interactions and failure states>.
- [ ] Run final checks and review the diff.
- [ ] Update affected documentation and report results.

## Verification evidence

| Check                    | Result  | Evidence or remaining issue |
| ------------------------ | ------- | --------------------------- |
| Formatting               | Not run |                             |
| TypeScript               | Not run |                             |
| Production build         | Not run |                             |
| Relevant browser suites  | Not run |                             |
| Full browser suite       | Not run |                             |
| Visual / keyboard review | Not run |                             |

## Decisions and follow-up

- Decision, reason and affected convention:
- Blocker or remaining item, with next action:
```

## Completion criteria

- Requested behaviour works and acceptance criteria are met.
- Application changes pass formatting, type checking, production build and the full existing
  Playwright suite. Documentation-only changes use the scope described in `AGENTS.md`.
- UI changes have been reviewed at relevant desktop/mobile widths and with keyboard and
  reduced-motion settings. No broken images, hidden controls, overflow or misleading content remain.
- Tests were not weakened to conceal failures. Every claimed result comes from an executed check.
- Changed architecture, commands, routes or UI conventions are reflected in the relevant docs.
- The final report distinguishes completed work, environmental blockers and outstanding failures.
  Mark work blocked or incomplete when required acceptance criteria cannot be verified.

## Keep the guides evolving

When implementing a requested change or fixing a confirmed issue, decide whether it establishes
a reusable rule. Update `DESIGN.md` for visual and interaction rules, `AGENTS.md` for coding and
test practices, and this file for planning and completion criteria. Update `README.md` when setup
or repository structure changes, and the wireframe notes when page composition changes.

Record the reason for a new convention and remove superseded advice. Treat historical mockups as
references and inspect current code when documentation disagrees with it. These guides direct future
work; they do not schedule background changes or authorize unrelated features.
