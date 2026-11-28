# Killit Frontend — Agent Instructions

## 1. Application Overview

Killit is an education technology platform helping university and pre-university students prepare for and excel in examinations.

The frontend is a single React Native application built with Expo, targeting:

- Web
- Android
- iOS

The web and mobile applications should provide substantially the same student experience.

The web platform additionally supports web-specific experiences such as public-facing pages and other browser-oriented functionality.

## 2. Technology Stack

Use the following technologies and conventions:

- React Native
- Expo
- Expo Router
- TypeScript with strict mode
- NativeWind for styling
- Axios for HTTP communication
- TanStack Query for server state
- React state and Context for client state
- React Hook Form for form management
- Zod for schema validation where appropriate
- Jest with jest-expo for testing
- React Native Testing Library for component testing

Use `@hookform/resolvers` to integrate Zod with React Hook Form where appropriate.

Before introducing or upgrading dependencies, verify compatibility with the project's installed Expo SDK and React Native versions.

Do not independently upgrade the Expo SDK or major dependencies without considering compatibility implications.

## 3. Platform Architecture

The application targets web, Android and iOS through one Expo project.

### Cross-platform development

- Implement shared functionality by default.
- Prefer shared components and application logic.
- Use responsive layouts where appropriate.
- Account for differences in screen dimensions, navigation conventions and platform capabilities.
- Avoid unnecessary duplication of screens.

### Platform-specific implementations

Expo platform-specific files may be used when an implementation genuinely differs by platform.

Supported conventions include:

- `.web.tsx`
- `.native.tsx`
- `.ios.tsx`
- `.android.tsx`

Use platform-specific implementations selectively.

Do not duplicate an entire feature merely because some of its presentation differs between platforms.

### Web-specific functionality

The web application may contain functionality that does not belong in the mobile application.

Examples include:
- Public landing pages.
- Public information pages.
- Browser-oriented experiences.
- Other web-exclusive product functionality.

Use Expo Router and its platform-specific routing capabilities appropriately.

Do not introduce Next.js or a separate web application.

## 4. Project Organization

Use a hybrid feature-oriented structure.

General responsibilities:

### `app/`
Owns application routing, layouts and route composition.

Use Expo Router conventions.

Avoid placing substantial business logic directly inside route files.

### `features/`
Contains product-specific functionality.

A feature may contain its own:
- Components.
- Hooks.
- Types.
- Utilities.
- API integration where appropriate.

Organize features around actual product domains.

Do not create empty feature directories or speculative abstractions.

### `components/`
Contains reusable UI components.

Distinguish genuinely shared components from components that belong exclusively to a feature.

### `services/`
Contains external service integrations and shared API infrastructure.

Centralize HTTP configuration and backend communication.

### `hooks/`
Contains genuinely reusable hooks that are not better owned by a specific feature.

### `constants/`
Contains application-wide constants and configuration values.

### `types/`
Contains genuinely shared frontend types.

Avoid duplicating types unnecessarily across features.

### `utils/`
Contains reusable, framework-independent utility functions.

Do not use this directory as a dumping ground for unrelated functionality.

## 5. Styling and UI

NativeWind is the primary styling solution.

Requirements:

- Maintain consistent styling conventions.
- Use reusable design tokens where appropriate.
- Prefer reusable components for repeated interface patterns.
- Support responsive layouts.
- Account for web, Android and iOS differences.
- Avoid unnecessary inline styling when NativeWind is appropriate.
- Use platform-specific styling only when justified.

Do not introduce another styling framework without a concrete requirement.

Do not build an elaborate design system before the product actually needs one.
refer to frontend/UI-SKILL.md

## 6. State Management

Use the following separation:

### Server state

TanStack Query manages data obtained from the backend.

Use it for:
- API queries.
- Mutations.
- Caching.
- Refetching.
- Server-state synchronization.

### Client state

Use React state for local component state.

Use React Context when state genuinely needs to be shared across a component subtree or application area.

Do not introduce Redux or Zustand without an identified requirement that existing mechanisms cannot reasonably handle.

Do not duplicate server state unnecessarily in Context or component state.

## 7. API Communication

The backend is a separate Django application.

The frontend communicates with it exclusively through documented APIs.

Use Axios for HTTP communication.

Requirements:

- Centralize Axios configuration.
- Use environment-based API base URLs.
- Handle errors consistently.
- Keep API communication out of presentation components.
- Use appropriate service and feature boundaries.
- Avoid hardcoding environment-specific URLs.
- Do not expose secrets in frontend environment variables.
- Respect the backend's API contract.

Frontend validation is not a substitute for backend validation.

Do not assume that client-side restrictions provide security.

## 8. Forms and Validation

Use React Hook Form for form management.

Use Zod for schema-based validation where appropriate, integrating it through `@hookform/resolvers`.

Requirements:

- Use appropriate TypeScript form-value types.
- Keep validation schemas understandable and maintainable.
- Handle submission states and server errors.
- Provide useful validation feedback.
- Use `Controller` where necessary for React Native controlled components.
- Avoid introducing custom form abstractions without a concrete requirement.
- Do not introduce a form library for trivial inputs that do not require one.

The backend remains authoritative for data validation.

Client-side validation improves usability but does not provide security.

## 9. Testing

Use Jest with jest-expo and React Native Testing Library, subject to compatibility with the installed Expo SDK.

Tests should cover meaningful functionality, including:

- Component behaviour.
- User interactions.
- Form validation.
- Important application logic.
- API integration behaviour where appropriate.

Mock external services and platform-specific dependencies where necessary.

Do not write tests merely to increase test counts.

Prioritize meaningful behaviour and regression coverage.

## 10. Code Quality

- Use TypeScript strict mode.
- Avoid unnecessary `any` types.
- Keep components focused.
- Avoid excessively large components.
- Separate presentation from complex application logic.
- Avoid duplicated functionality.
- Handle loading, empty and error states appropriately.
- Follow established React and Expo conventions.
- Avoid premature abstractions and overengineering.

Do not introduce dependencies merely because they are commonly used in other projects.

## 11. Development Workflow

Before implementing a task:

1. Understand the requirements.
2. Inspect the relevant implementation.
3. Identify affected routes, features and shared components.
4. Identify platform-specific implications.
5. Check existing dependencies before introducing new ones.
6. Present a plan for substantial changes.
7. Implement only the agreed scope.
8. Add or update tests.
9. Run relevant checks.
10. Report results and outstanding issues.

Preserve existing functionality unless the requirements explicitly change it.

Avoid unrelated refactoring.

## 12. Backend Boundary

The backend is an independent Django application.

- Do not import backend implementation code.
- Do not duplicate backend business logic.
- Treat API contracts as the source of truth for backend interactions.
- Do not assume frontend validation is sufficient.
- Do not implement authentication or authorization rules solely on the client.
- Do not introduce a shared frontend/backend source-code package.

## 13. Completion Report

For substantial tasks, report:

- Changes made.
- Important files created or modified.
- Dependencies introduced or changed.
- Platform-specific considerations.
- Tests and checks performed.
- Known limitations.
- Outstanding issues.

Never claim successful verification when checks have not actually been performed.