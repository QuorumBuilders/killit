# Contributing to Killit

Thank you for your interest in contributing to Killit.

Killit is an exam-preparation platform built around structured learning resources, CBT simulations, and gamified practice. Contributions should help improve the platform while maintaining consistency, reliability, and a clear separation between its frontend and backend applications.

## Repository Structure

Killit is a monorepo containing two independent applications:

- `frontend/` — Expo application for web, Android, and iOS.
- `backend/` — Django backend and REST API.

Keep application-specific changes within their respective directories. The frontend and backend communicate through documented API contracts and must not import each other's implementation code.

## Development Setup

Before contributing, consult the application-specific documentation:

- [Frontend README](frontend/README.md)
- [Backend README](backend/README.md)

Follow the documented installation, environment configuration, and development instructions for the application you intend to modify.

## Branching

Use descriptive branch names that identify the area and purpose of a change.

Examples:

- `feat(frontend)/auth`
- `fix(backend)/otp-validation`
- `docs(root)/readme`
- `refactor(frontend)/navigation`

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

### Frontend Changes

- Use TypeScript strict mode and follow the existing Expo Router structure.
- Reuse established theme tokens and UI conventions.
- Maintain compatibility with web, Android, and iOS unless a change is explicitly platform-specific.
- Preserve accessibility and responsive behavior.
- Keep API communication within the established frontend data-access patterns.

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
- Identify the affected application (`frontend`, `backend`, or repository-wide).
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
