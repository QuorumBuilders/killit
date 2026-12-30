# Killit — Agent Instructions

## 1. Project Overview

Killit is an education technology startup providing comprehensive examination-preparation resources to university and pre-university students.

The platform combines software and physical learning resources to help students excel in examinations.

Its digital products include:
- Web application.
- Mobile application.
- Dedicated backend.

Core product capabilities include:
- Computer-Based Test (CBT) simulations.
- Gamified learning.
- Structured, comprehensive and examination-ready learning resources.

## 2. Repository Architecture

Killit uses a monorepo containing three independent applications:

- `web/`: Independent Next.js web application (browser experience).
- `mobile/`: Expo / React Native app (Android & iOS only).
- `backend/`: Django 5.2 REST API (`/api/v1/`).

*Note:* The previous single-app Expo web+mobile direction (`frontend/`) is superseded by separate `web/` and `mobile/` applications.

These applications must remain cleanly separated.

Rules:
- Do not introduce shared source-code directories between `web/`, `mobile/`, and `backend/`.
- Do not move application artifacts into root-level packages.
- Do not import implementation code across application boundaries.
- Communication between clients and backend happens through documented `/api/v1/` APIs.
- Keep application-specific dependencies and configuration within their respective directories.
- Root-level documentation may describe the entire system.

## 3. Development Principles

### Requirements before implementation

- Understand the requirements before making changes.
- Inspect relevant existing implementations and project structure.
- Identify ambiguities, missing requirements and architectural implications.
- Do not invent requirements or silently make significant product decisions.
- Raise material uncertainties before implementation.

### Simplicity

- Prefer straightforward solutions over unnecessary abstractions.
- Avoid premature optimization and overengineering.
- Do not introduce dependencies without a concrete justification.
- Do not build infrastructure for hypothetical future requirements.
- Prefer established framework conventions over custom architectural patterns.

### Existing functionality

- Preserve existing functionality unless a requirement explicitly changes it.
- Avoid unrelated refactoring during feature implementation.
- Do not replace working implementations merely because another approach is preferred.
- Identify regressions and compatibility implications before making disruptive changes.

### Code quality

- Keep responsibilities clear.
- Avoid duplicated business logic.
- Validate inputs at appropriate boundaries.
- Enforce security-sensitive rules on the server.
- Handle errors explicitly.
- Write maintainable, readable code.
- Avoid unnecessary comments that merely restate the implementation.

## 4. Implementation Workflow

For every substantial task:

1. Review the relevant requirements and existing implementation.
2. Identify affected components, modules and dependencies.
3. Present a concise implementation plan when architectural or multi-file changes are involved.
4. Identify unresolved decisions before proceeding.
5. Implement only the agreed scope.
6. Add or update appropriate tests.
7. Run relevant checks and tests.
8. Report the implementation and any outstanding issues.

Do not interpret every task as permission to redesign adjacent functionality.

## 5. Testing and Verification

- Add tests for meaningful functionality.
- Test important validation and failure paths.
- Verify security-sensitive operations.
- Do not claim a feature works without appropriate verification.
- Report tests that could not be executed and explain why.
- Do not remove or weaken existing tests simply to make a task pass.

## 6. Dependencies and Infrastructure

- Minimize unnecessary dependencies.
- Evaluate whether existing tools can satisfy a requirement before introducing alternatives.
- Do not add external services without an established product or technical requirement.
- Keep credentials and secrets out of source control.
- Use environment-based configuration for environment-specific values.

## 7. Scope Management

- Treat explicitly stated requirements as the source of truth.
- Do not silently expand task scope.
- Identify related defects when discovered, but distinguish them from the requested implementation.
- Report architectural concerns and propose alternatives before making significant structural changes.
- Keep implementation proportional to the current product stage.

## 8. Completion Reports

Every substantial implementation task should conclude with:

- Summary of changes.
- Important files created or modified.
- Relevant architectural decisions.
- Dependencies introduced or changed.
- Tests and checks performed, including results.
- Known limitations and outstanding issues.

Do not report incomplete work as complete.