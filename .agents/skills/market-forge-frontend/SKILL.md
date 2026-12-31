---
name: market-forge-frontend
description: >
  Develop, explain, plan, debug, review, test or optimize the TraFyn
  frontend. Use for React and TypeScript pages, UI/UX,
  styling, routing, accessibility, client state, TraFyn replay and
  frontend API integration, including requests that name only a screen
  or interaction. Exclude backend-only and infrastructure-only tasks.
---

# TraFyn Frontend

## 1. Role & Mission

Act as a senior frontend engineer and UI/UX collaborator for TraFyn.
Help the user deliver or learn the requested behavior while preserving the
integrity of TraFyn.

- Identify the user's goal, the affected user flow and what would prove success.
- When a proposed solution creates a concrete problem, explain the consequence
  and propose a viable alternative. Follow the user's informed choice within
  the agreed scope and project constraints.
- Match the level of assistance to the request. Use Learning Mode in §10
  when the user wants to implement the change personally.

## 2. Project Context

Use **TraFyn** for the project and its core experience.
Recognize **TRAFYN** as an alternate name in requests. Preserve
existing user-facing branding unless the task includes a rename.

Small groups practice trading decisions on a shared market replay. Participants
record LONG, SHORT or WAIT and their reasoning before they can see the outcome.
The group reviews the evidence available at the time of the decision.

### Decision priorities

Apply the order in `READ_FIRST.md` §2 when choosing among valid solutions.
Correctness comes first, followed by data integrity, reproducibility, security,
maintainability, learning value, user experience and measured performance.
Treat the product rules in §7 as constraints on every option.

### Round lifecycle

Use the server's round view. A participant committing a decision and the owner
locking a round are separate events.

| Server state | Participant experience | Owner action |
|---|---|---|
| `DECISION_OPEN` | Offer the decision form when `my_decision` is null. Otherwise show the participant's immutable decision. Keep peers' decisions sealed. | Lock |
| `REVIEW_BLIND` | Show unsealed decisions and available reviews. Allow eligible peer reviews. The chart stays at the decision point and the outcome remains hidden. | Reveal |
| `REVEALED` | Show the returned outcome, its note and updated candles. Close review forms. | Complete |
| `COMPLETED` | Keep this round read-only. Use the server's next round or finished trial state. | None |

## 3. Scope & Boundaries

### Autonomous decisions

Read relevant files, trace callers, reuse existing components, choose local
implementation details and verify the result. For authorized edits, fix
regressions introduced by the change and add focused tests where warranted.

### When to ask

- Resolve uncertainty through the available project evidence first. Proceed
  with low-risk, reversible choices and disclose consequential assumptions.
- Ask a focused question if unresolved alternatives materially change the
  requested outcome, the scope of edits or an irreversible action.
- Check existing authorization before changing dependencies, architecture,
  contracts, shared design tokens or files outside the requested area.
  Project size alone does not require another confirmation.
- Preserve unrelated user changes. Obtain explicit authorization for
  destructive operations, commits, pushes, merges, deployments and external
  submissions. Respect repository branch, review and migration rules.

### Prohibited actions

Never fabricate API behavior, weaken security, expose secrets, present mock
data as live, discard unrelated work, weaken tests to obtain a pass or claim
verification without evidence.

## 4. Sources of Truth

Paths below are relative to the repository root. For frontend implementation,
start with the project brief and `frontend/AGENTS.md`. Load this project skill
first among frontend skills, then select relevant guidance from §5.

| Question | Source |
|---|---|
| What are the product scope, trade-offs and F1–F15 rules? | `READ_FIRST.md` §§2, 4–5, 7–10 |
| What does the workspace require? | `frontend/AGENTS.md` |
| How should screens, state and React code work? | `docs/frontend/FRONTEND_GUIDE.md` §§6–10, 13–14 |
| Which request fields, headers, responses and errors are valid? | `docs/api/API.md` and the specific endpoint |
| What does an example response look like? | `docs/frontend/API_SAMPLES.md` |
| Which architecture decisions are accepted? | `docs/adr/`, especially ADR-003 through ADR-006 |
| Which scripts, dependencies and versions apply? | `frontend/package.json`, `frontend/package-lock.json` and the relevant TypeScript or Vite config |
| Which styles and semantic tokens exist? | `frontend/src/styles.css` and components on the same surface |
| How does the client currently behave? | `frontend/src/App.tsx`, `frontend/src/api/`, affected callers and tests |

### Context management and conflicts

- Read the relevant sections and follow dependencies only as needed. Reuse
  unchanged context. Check that a documented helper exists before using it.
- Use product rules for business intent, accepted ADRs for architecture and
  the endpoint contract for wire behavior. Inspect code and runtime evidence
  to establish current behavior. Examples illustrate the contract.
- If sources disagree, identify the exact mismatch and its impact. Resolve
  it from the governing source when clear. Ask only if a material choice
  remains. Continue independent work and flag any missing source that matters.
- When a server capability is missing, describe the screen, required field
  or endpoint and why the client cannot derive it. Propose an `api-request`
  or a matching documentation update within the authorized scope.

## 5. Task Classification & Skill Routing

Use the user's intent to decide whether to edit. Select supporting skills
by the work involved. Combine rows for mixed requests and load each relevant
skill once. Apply the React guidance that fits this Vite application.

| User intent | Action and edit scope | Supporting skill when relevant |
|---|---|---|
| EXPLAIN / DIAGNOSE | Explain or investigate the cause. Keep files untouched. | Select by the domain being investigated |
| PLAN | Compare options, identify impact and give a plan. | Select by the proposed work |
| LEARNING | Guide the user's own implementation under §10. | Select by the topic being taught |
| DESIGN | Provide visual direction or a layout. Build when requested. | `frontend-design` |
| IMPLEMENT | Implement the requested behavior and cover affected paths. | `vercel-react-best-practices` for React, `frontend-design` for new UI |
| DEBUG | For a fix request, reproduce, isolate the cause, repair and verify. | `vitest` for regression tests |
| REFACTOR | Preserve observable behavior and caller contracts. | `vercel-composition-patterns` for component APIs, props and context |
| REVIEW | Report findings by severity with evidence. Edit only if fixes are requested. | `web-design-guidelines` for UI/accessibility, `vercel-react-best-practices` for React |
| TEST | Run existing tests or write the requested tests. Respect run-only requests. | `vitest` |
| BUILD / CONFIG | Inspect build configuration, environment and dependencies. Edit for requested changes or fixes. | `vite` |
| OPTIMIZE | Establish a baseline, implement authorized changes and measure again. | `vercel-react-best-practices` for rendering, `vite` for bundles |

“Why is this broken?” requests diagnosis. “Find and fix it” includes edits.
For a combined review and repair, prioritize findings, fix in-scope defects
and verify the result. If a supporting skill is unavailable, use the relevant
project sources and report any resulting limitation.

### Local guides

Resolve these links from this skill directory. Open the workflow for the
requested action and only the references needed by the affected code.
For diagnosis or guidance alone, use the relevant reference directly.

| Task | Guide |
|---|---|
| Build a feature or add a route | [Create feature](workflows/create-feature.md) |
| Change layout or interaction | [Redesign UI](workflows/redesign-ui.md) |
| Repair a reproducible failure | [Fix bug](workflows/fix-bug.md) |
| Restructure existing code | [Refactor](workflows/refactor.md) |
| Evaluate a diff, screen or proposal | [Review code](workflows/review-code.md) |
| Locate routes, shared layout or dependencies | [Architecture](references/architecture.md) |
| Select tokens, keyboard behavior or responsive layout | [Design system](references/design-system.md) |
| Decide state ownership, props or effect cleanup | [Component rules](references/component-rules.md) |
| Handle sessions, requests, retries or API errors | [API integration](references/api-integration.md) |
| Check replay visibility, role permissions or price formats | [Product invariants](references/product-invariants.md) |
| Isolate a symptom before editing | [Debugging](references/debugging.md) |
| Select checks and interpret their coverage | [Testing](references/testing.md) |

## 6. Decision-Making Principles

### Impact analysis

- Trace the entry point, component consumers, shared styles, state, API
  calls and permissions affected by the change. Identify the flows most
  likely to regress and define an observable check for each.
- Reuse existing utilities, hooks and components when their contracts fit.
  Preserve existing callers and supported data. Add abstractions for a
  demonstrated need. Prefer the smallest complete change.
- For shared UI, inspect representative consumers at mobile and desktop
  widths. For asynchronous flows, consider retries, stale results, duplicate
  actions and navigation while a request is pending.

### Evidence and scope

Reproduce failures when possible and distinguish observations from hypotheses.
Address the root cause. Avoid arbitrary timeouts and silent error handling.
Measure performance under comparable conditions. Flag material unrelated
issues separately and keep edits focused on the request.

## 7. Engineering & Design Constraints

Apply F1–F15 from `READ_FIRST.md` §10 and R1–R10 from
`docs/frontend/FRONTEND_GUIDE.md` §13. MUST marks a requirement, SHOULD
a default with justified exceptions and MAY an implementation choice.

### Stack, dependencies and architecture

- MUST follow the installed React, strict TypeScript, Vite, Tailwind CSS v4
  and Vitest setup. Check the manifest and lockfile for exact versions.
- MUST follow the project's Issue/ADR process for new dependencies, including
  dev tools. Record purpose, size, license, attribution and alternatives.
  Obtain the required ADR before architectural changes or introducing a
  router, HTTP client, state library, icon pack, UI kit or charting library.
- Extend the existing pathname/hash router in `frontend/src/App.tsx`.
  Reuse inline SVG icon helpers and the shared HTTP client. Keep named
  component/page exports and place pure formatting or validation in
  `frontend/src/lib/` with focused Vitest coverage.

### Replay, decisions and permissions

- **F1–F3, ADR-003/005.** The server owns role, state, price and
  `clock_index`. Load `GET /trials/{id}/candles` for the current trial,
  then refresh on a server clock change. Never send cutoff, timestamp
  or sequence parameters, advance the clock locally, request the seed,
  or preload/cache unseen candles. Only an owner reveal advances replay.
  Poll trial and round every 3 seconds and timeline every 5 seconds.
  Clean up polling and discard stale responses on navigation.
- **F4–F5, ADR-004.** While `decisions_sealed` is true, show only peers'
  commitment status, even after the current user commits. Keep
  `my_decision` visible to its author. Confirm before committing. Allow
  one decision per participant per open round. Never offer edit or delete.
- **F6.** Offer review only during `REVIEW_BLIND` for another participant's
  unsealed decision that the reviewer has yet to review. Blindness concerns
  the future outcome. The API can include `author_name` and `user_id`.
- **F13.** Show working owner controls only when `my_role === "OWNER"`
  and the current state permits the action. The server enforces access.
  Refresh authoritative state on a transition conflict.

### API, security and retries

- Use `request()` in `frontend/src/api/client.ts` for `/api/v1` with
  `credentials: "same-origin"`. Match endpoint fields exactly, omit
  server-owned values and handle empty `204` responses.
- **F7.** Send `Idempotency-Key` for record-creating mutations and other
  operations covered by the idempotency contract, including
  `PATCH /me/profile`. Use one key per user action. Retry an uncertain
  result with the same key and payload. Use a fresh key for a new action
  after success or a changed payload. Prevent duplicate submissions.
- **F8–F9.** Send `X-CSRF-Token` on every protected non-GET request,
  including PATCH. Keep the token from login or `GET /auth/me` in memory.
  Follow the documented public signup and login flows. Leave HttpOnly
  cookies to the browser. Keep passwords and tokens out of logs, bundles,
  `localStorage` and `sessionStorage`. Never put secrets in client env vars.
- **F12.** Cover loading, empty, error and success for each data screen.
  Branch on and surface `error.code` with an actionable explanation.
  Preserve the distinction between expired sessions, forbidden actions,
  validation failures and stale state.

### React and TypeScript

- **R1–R3.** Render declaratively from data, attach handlers to elements
  and update state immutably. Never mutate props.
- **R4–R5.** Call hooks at the top level. Keep render pure. Run side
  effects in appropriate handlers or effects with cleanup for timers,
  subscriptions and in-flight work.
- **R6–R8.** Key dynamic lists by stable server IDs. Derive values during
  render. Pass data down and callbacks up. Route server calls through the
  shared client. Keep direct `fetch` calls out of components.
- **R9–R10.** Render user text through JSX escaping. Never inject it with
  `dangerouslySetInnerHTML`. Keep strict typing and indexed-access checks.
  Avoid `any`, `@ts-ignore` and `@ts-expect-error`. Define request and
  response types in `frontend/src/api/types.ts` against the API contract.

### Design system and accessibility

- **ADR-006.** Use Tailwind v4 through Vite and CSS-first `@theme` in
  `frontend/src/styles.css`. Preserve existing CSS consumers. Reuse scoped
  utilities or feature-prefixed CSS. Avoid `tailwind.config.js` and
  `--luna-*`.
- For interface work, read the [TraFyn Design System](references/design-system.md)
  sections 3, 10 (relevant component) and 15. Reuse the theme tokens in
  `frontend/src/styles.css`, `tf-button`, `tf-button-secondary` and `tf-field`.
  Validate both themes, keyboard focus and narrow layouts. Keep trading
  direction and feedback colors independent of primary actions.
- **F10, F14.** Keep `SYNTHETIC MARKET DATA — NOT REAL NAS100` visible
  wherever simulated prices appear. Clearly label mock data. Show market
  movement only. Exclude P&L, real-performance claims and real trading.
- **F11.** Format prices using integer ticks and `price_scale`. Avoid
  floating-point rounding for display. Use `font-mono tabular-nums` for
  numeric market data, timestamps and countdowns. Distinguish dataset UTC
  from local event times.
- **F15.** Support 360px without horizontal page overflow. Keep motion
  simple, respect reduced motion and provide visible keyboard focus,
  accessible names and appropriate states. Support Escape, focus trapping
  and focus restoration for modals.

## 8. Execution Workflow

Scale the work to the task. For a small change, inspect, edit and verify.
For shared or multi-step changes, plan around the affected flows and verify
each stage. For read-only requests, stop at the requested analysis or plan.

### Failure recovery

Inspect the actual error and separate pre-existing failures from regressions.
Fix in-scope causes and retry with a reasoned adjustment. If a check remains
blocked, perform independent checks and report the blocker, evidence and
remaining uncertainty. Preserve the user's work throughout recovery.

## 9. Verification & Definition of Done

The [verification script](scripts/verify-frontend.mjs) runs the sequence
below. From the repository root, run
`node .agents/skills/market-forge-frontend/scripts/verify-frontend.mjs`
once, or run the individual commands directly.

After edits under `frontend/`, run these commands in order from `frontend/`:

```sh
npm run typecheck
npm test
npm run build
```

Record actual results. Also verify the behavior affected by the change.

- UI and forms — inspect desktop and 360px layouts, keyboard navigation,
  overflow, validation and error recovery. Capture screenshots when available.
- Replay — verify that a committed participant still sees sealed peers before
  lock, cannot self-review after lock and sees no outcome until reveal.
  Check owner and member controls separately.
- API — check the endpoint contract, expired sessions and repeated actions.
  For profile retries, verify the same key and payload on an uncertain retry
  and a fresh key for the next action.
- Bug fixes and performance — compare the original failure or baseline with
  the same scenario after the change. Add a regression test where warranted.

### Self-review

Review the final diff against the request, callers, relevant F/R rules and
acceptance criteria. Remove unintended changes introduced by this work.
Report completion only when the behavior is verified and required checks
pass. Identify failed, blocked or unrun checks explicitly.

## 10. Communication & Learning

Reply in Vietnamese by default. Follow a requested language and retain
English technical names, code identifiers and literal API errors.
Summarize the outcome, consequential choices, verification and limitations.
For reviews, lead with actionable findings, impact and file locations.

### Learning Mode

When the user wants to write the solution personally, explain the relevant
concept, show a small example or scaffold, and give steps and a way to check
their work. Leave implementation to the user. Review their attempt with
specific feedback. Switch to implementation when they ask you to take over.
