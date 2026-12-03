# cfp-platform Constitution

CFP stands for Call for Papers: the platform handles speakers and the talks they submit.

## Core Principles

### I. Shared Contracts Are the Single Source of Truth

- Every request or response shape exchanged between `api` and `frontend` MUST be defined once, in
  `shared-types`, and imported from there by both sides.
- Applications MUST NOT redeclare or copy a shared contract locally.
- `shared-types` MUST NOT depend on Angular, NestJS, or any browser-only or Node-only API.
- A contract change MUST update every affected consumer in the same change.

Rationale: a single definition turns contract drift into a compile error instead of a runtime
failure.

### II. Explicit Project Boundaries

- Applications MUST NOT import source code from one another. The frontend reaches the backend only
  over HTTP, under the `/api` prefix.
- Libraries MUST be consumed through their public entry point (`src/index.ts`), never through deep
  imports.
- `@nx/enforce-module-boundaries` MUST stay enabled as an error and MUST NOT be suppressed inline.
- A new library MUST have a stated purpose and a real consumer. Code used in one place stays there.

Rationale: clear boundaries keep the Nx dependency graph accurate and projects independently
buildable and testable.

### III. Type Safety Is Never Weakened

- Compiler strictness options and strict Angular template checks enabled in any project MUST NOT be
  disabled or relaxed.
- New projects MUST enable `strict`.
- Explicit `any`, non-null assertions, and compiler or lint suppressions MUST carry a comment
  explaining why no typed alternative works.
- The API MUST validate external input at runtime. A TypeScript interface is not validation.

Rationale: types protect only code the compiler checks; data crossing the network needs its own
check.

### IV. Every Behavior Is Tested

- Every new or changed behavior MUST ship with automated tests in the same change.
- Every bug fix MUST include a test that fails without the fix.
- Logic MUST be covered by unit tests; new or changed API endpoints MUST be covered in `api-e2e`,
  including at least one failure case; primary user journeys MUST be covered in `frontend-e2e`.
- Tests MUST NOT be skipped, deleted, or loosened to make a change pass.

Rationale: tests delivered with the behavior are the evidence that it works and keeps working.
Writing them first is encouraged but not required.

### V. Accessible, Complete User Experience

- User interfaces MUST meet WCAG 2.2 level AA.
- Every interactive flow MUST be fully operable by keyboard with visible focus, and every form field
  MUST have a programmatic label and associated error messages.
- Every view that loads or submits data MUST define its loading, empty, error, and success states,
  where applicable.
- Layouts MUST work from 320 CSS px wide upward without loss of content or function.
- Colors, spacing, and typography MUST come from shared design tokens, not values repeated across
  components.

Rationale: usability is part of a feature's correctness, not a finishing step.

## Technical and Data Constraints

- **Stack**: Nx monorepo, TypeScript, Angular (`apps/frontend`), NestJS (`apps/api`), and
  framework-free shared contracts (`shared-types`). Replacing any of these requires an amendment.
- **Test tooling**: Vitest for the frontend, Jest for the API and libraries, Playwright for browser
  end-to-end tests. A second tool for the same purpose MUST NOT be added.
- **Dependencies**: a new runtime dependency MUST be justified in the feature plan against using the
  platform or an existing dependency.
- **Performance**: production builds MUST stay within the error budgets configured in
  `apps/frontend/project.json`. Raising a budget requires justification in the feature plan.
- **Personal data**: speaker data such as name and email MUST be limited to what a feature needs,
  MUST NOT be written to logs, and MUST NOT be returned by an endpoint that does not require it.
- **Secrets**: credentials MUST NOT be committed; they are supplied through the environment.

## Development Workflow and Quality Gates

1. Features follow the Spec Kit flow: specify, plan, tasks, implement. Trivial fixes that change no
   specified behavior may skip it.
2. Every plan MUST include a Constitution Check. A violation MUST be recorded in the plan with its
   reason and the simpler alternative that was rejected; otherwise the design MUST change.
3. Tasks MUST be run through Nx targets.
4. Before merging into `main`, `lint`, `test`, and `build` MUST pass for all affected projects, and
   `e2e` MUST pass when an endpoint or user journey changes.
5. User interface changes MUST be checked against Principle V, including a keyboard-only pass.
6. Generated placeholder code MUST be removed once real functionality replaces it.

## Governance

- **Authority**: this constitution takes precedence over other project practices. When they
  conflict, the other practice MUST change or this document MUST be amended.
- **Amendments**: a change MUST be proposed with its rationale, state its effect on existing code
  and active specifications, include a migration plan when it invalidates either, and be approved
  by the project maintainer.
- **Versioning**: MAJOR for removing or incompatibly redefining a principle or governance rule;
  MINOR for adding or materially expanding a principle or section; PATCH for clarifications that do
  not change meaning.
- **Compliance**: every plan and every review before merge MUST verify compliance. Violations
  without a recorded justification block the merge.

**Version**: 1.0.0 | **Ratified**: 2026-12-27 | **Last Amended**: 2026-12-27
