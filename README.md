# Killit

**Prepare smarter. Practice better. Perform with confidence.**

Killit is an exam-preparation platform for university and pre-university learners.

## Current Features

- Email account registration, verification, sign-in, sign-out, and password reset.
- One Expo app targeting web, Android, and iOS, with light, dark, and system appearance preferences.
- A versioned Django REST API with an OpenAPI schema.

CBT simulations, structured learning resources, gamified practice, and progress tracking are planned, not implemented. Institutions, courses, and subjects organize learning content; users do not need an institutional or course affiliation to create an account.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | Expo, React Native, TypeScript |
| Navigation | Expo Router |
| Styling | NativeWind |
| Data fetching | TanStack Query, Axios |
| Backend | Django, Django REST Framework |
| Database | SQLite (local development), PostgreSQL (production; Supabase supported) |
| API documentation | OpenAPI, drf-spectacular |

## Repository Structure

Killit is maintained as a monorepo containing two independent applications.

```text
killit/
├── frontend/    # Expo application (Web, Android, iOS)
├── backend/     # Django backend and REST API
└── README.md    # Project overview
```

The frontend and backend are developed independently and communicate through versioned API endpoints. They do not share application source code.

## Architecture

- **Frontend:** Provides the user-facing application across web and mobile platforms.
- **Backend:** Handles authentication, application logic, data management, and API services.
- **Database:** SQLite is the local default. Production uses PostgreSQL; Supabase is a supported host.

The backend also provides the foundation for future Django-served administrative interfaces.

## Getting Started

Development setup instructions are maintained separately for each application.

### Prerequisites

- [Node.js](https://nodejs.org/)
- [uv](https://docs.astral.sh/uv/)
- Python version specified by the backend project
- PostgreSQL access for production or PostgreSQL-specific verification; not required for local setup

### Frontend

See [Frontend Documentation](frontend/README.md) for installation, configuration, and development instructions.

### Backend

See [Backend Documentation](backend/README.md) for installation, environment configuration, database setup, API documentation, and verification commands.

## Project Status

Killit is under active development. The repository currently contains the frontend and backend foundations, including account authentication. Additional learning, assessment, and administrative capabilities are being developed incrementally.

Refer to the application documentation for the current implementation details.

## Contributing

Contribution guidelines are available in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

License information will be added when the project's licensing terms are established.
