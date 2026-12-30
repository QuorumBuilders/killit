# Contributing to Killit

Thank you for your interest in contributing to Killit.

Killit is an exam-preparation platform built around structured learning resources, CBT simulations, and gamified practice. Contributions should help improve the platform while maintaining consistency, reliability, and a clear separation between its frontend and backend applications.

## Repository Structure

Killit is a monorepo containing three independent applications:

- `web/` — Independent Next.js web app (browser experience).
- `mobile/` — Expo / React Native app (Android & iOS only).
- `backend/` — Django 5.2 REST API (`/api/v1/`).

*Note:* The previous single-app Expo web+mobile direction (`frontend/`) is superseded by separate `web/` and `mobile/` applications.

Keep application-specific changes within their respective directories. The web, mobile, and backend applications communicate through documented API contracts and must not import each other's implementation code.

## Development Setup

Before contributing, consult the application-specific documentation:

- [Mobile README](mobile/README.md)
- [Backend README](backend/README.md)
- `web/.env.example` for local Next.js configuration and proxy setup.

Follow the documented installation, environment configuration, and development instructions for the application you intend to modify.

## Branching

Use descriptive branch names that identify the area and purpose of a change.

Examples:

- `feat(web)/landing-page`
- `feat(mobile)/auth`
- `fix(backend)/otp-validation`
- `docs(root)/readme`
- `refactor(mobile)/navigation`

Avoid committing directly to `main` for feature development.

## Commit Messages

Use clear, descriptive commit messages. Prefer the conventional commit format:

```text
type(scope): description
```

Common types:

- `feat` — new functionality.
- `fix` — bug fixes.
- `docs` — documentation changes.
- `refactor` — code restructuring without changing behavior.
- `test` — test additions or modifications.
- `chore` — maintenance and tooling changes.

Examples:

```text
feat(backend): implement email verification
fix(frontend): handle expired access tokens
docs: update repository setup instructions
```

## Development Guidelines

- Follow the conventions and established architecture of the application being modified.
- Keep changes focused on the task.
- Avoid unnecessary dependencies and premature abstractions.
- Validate inputs and enforce security-sensitive rules on the backend.
- Do not trust client-supplied roles, permissions, or account status.
- Keep API contracts consistent and document breaking changes.
- Update relevant documentation when behavior, configuration, or setup instructions change.
- Never commit secrets, credentials, private keys, or populated environment files.

### Backend and Database Changes

- Follow Django conventions and use Django's migration framework.
- Generate migrations with `makemigrations`.
- Prefer portable Django ORM migration operations.
- Do not hand-author database-specific SQL or procedural migration logic when Django can represent the change.
- Database-specific migration logic must be justified and discussed before implementation.
- Maintain compatibility with the project's supported database environments: SQLite for local development and PostgreSQL for production.
- Keep Django model state, migration state, and the actual database schema consistent.
- Never modify Django or third-party package migrations.

### Web & Mobile Changes

- **Web (`web/`):** Use TypeScript strict mode, Next.js App Router conventions, semantic theme tokens, and accessible responsive layouts.
- **Mobile (`mobile/`):** Use TypeScript strict mode and follow the existing Expo Router structure targeting Android and iOS.
- Reuse established theme tokens and UI conventions.
- Preserve accessibility and responsive behavior.
- Keep API communication within the established data-access patterns.

## Testing and Verification

Before submitting a contribution:

1. Run the relevant tests for the application you modified.
2. Run the available linting, type-checking, or build checks.
3. Verify that existing functionality affected by your changes still works.
4. Include any relevant test results in your pull request.

Do not claim checks passed if they were not run.

## Pull Requests

Pull requests should:

- Have a clear title and description.
- Explain the problem being addressed and the proposed change.
- Identify the affected application (`web`, `mobile`, `backend`, or repository-wide).
- Include relevant testing and verification results.
- Mention configuration or environment changes.
- Include screenshots for significant UI changes where appropriate.
- Identify known limitations or incomplete work.

Keep pull requests focused. Large changes should be divided into smaller, logically related contributions where practical.

## Security

Do not commit secrets, expose private user data, or introduce insecure authentication and authorization behavior.

If you discover a security vulnerability, avoid publishing exploit details in a public issue. Report it privately to the project maintainers.

## Questions and Discussions

For questions about implementation, architecture, or proposed features, open a discussion or issue with enough context for maintainers to understand the problem.

Thank you for contributing to Killit.
