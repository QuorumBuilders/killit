# Killit

**Prepare smarter. Practice better. Perform with confidence.**

Killit is an exam-preparation platform for university and pre-university learners.

## Current Features

- Email account registration, verification, sign-in, sign-out, and password reset.
- Dedicated Next.js web application (`web/`) and Expo mobile application (`mobile/`, Android & iOS only) with light, dark, and system appearance preferences.
- A versioned Django 5.2 REST API (`backend/`) with an OpenAPI schema (`/api/v1/`).

*Note:* The previous single-app Expo web+mobile direction is superseded by separate `web/` and `mobile/` applications.

CBT simulations, structured learning resources, gamified practice, and progress tracking are planned, not implemented. Institutions, courses, and subjects organize learning content; users do not need an institutional or course affiliation to create an account.

## Technology Stack

| Component | Technologies |
|---|---|
| Web (`web/`) | Next.js (App Router), React, TypeScript, Tailwind CSS |
| Mobile (`mobile/`) | Expo, React Native, TypeScript, Expo Router, NativeWind |
| Mobile data fetching | TanStack Query, Axios |
| Backend (`backend/`) | Django 5.2, Django REST Framework |
| Database | SQLite (local development), PostgreSQL (production; Supabase supported) |
| API documentation | OpenAPI, drf-spectacular |

## Repository Structure

Killit is maintained as a monorepo containing three independent applications.

```text
killit/
├── web/         # Independent Next.js web app (browser experience)
├── mobile/      # Expo / React Native app (Android & iOS only)
├── backend/     # Django 5.2 REST API (/api/v1/)
└── README.md    # Project overview
```

The web, mobile, and backend applications are developed independently and communicate through versioned API endpoints (`/api/v1/`). They do not share application source code.

## Architecture

- **Web (`web/`):** Provides the independent browser experience using Next.js App Router.
- **Mobile (`mobile/`):** Provides the Android and iOS application using Expo / React Native.
- **Backend (`backend/`):** Handles authentication, application logic, data management, and `/api/v1/` API services.
- **Database:** SQLite is the local default. Production uses PostgreSQL; Supabase is a supported host.

The backend also provides the foundation for future Django-served administrative interfaces.

## Getting Started

Development setup instructions are maintained separately for each application.

### Prerequisites

- [Node.js](https://nodejs.org/)
- [uv](https://docs.astral.sh/uv/)
- Python version specified by the backend project
- PostgreSQL access for production or PostgreSQL-specific verification; not required for local setup

### Web

See `web/.env.example` for local Next.js configuration and dev API proxy setup.

### Mobile

See [Mobile Documentation](mobile/README.md) for installation, configuration, and development instructions.

### Backend

See [Backend Documentation](backend/README.md) for installation, environment configuration, database setup, API documentation, and verification commands.

## Project Status

Killit is under active development. The repository currently contains the `backend/` account/authentication API, the `mobile/` Expo application foundation, and the initial `web/` Next.js scaffold. Additional learning, assessment, and administrative capabilities are being developed incrementally.

Refer to the application documentation for the current implementation details.

## Contributing

Contribution guidelines are available in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

License information will be added when the project's licensing terms are established.
