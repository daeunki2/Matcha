
# Matcha

A full-stack dating platform developed as part of the 42 curriculum.

Matcha is designed to connect users based on their profiles,
interests, preferences, and location, while providing authentication,
user interactions, and communication features.

**Project status: In active development**

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular, TypeScript |
| Backend | Python, Flask |
| Database | PostgreSQL, Psycopg |
| Authentication | JWT, OAuth 2.0, Argon2 |
| API Documentation | OpenAPI, Swagger UI |
| Infrastructure | Docker, Docker Compose |
| External Services | Google OAuth, 42 OAuth, Photon Geocoding |

## Architecture

The application follows a client-server architecture with separate
frontend, backend, and database services.

```mermaid
flowchart TD
    U[User Browser] --> F[Angular Frontend]
    F -->|REST API| B[Flask Backend]
    B --> V[Validation and Authorization]
    V --> S[Business Logic]
    S --> D[(PostgreSQL)]
    S --> P[Photo Storage]
    S --> E[External Services]
```

All application services run in a Docker Compose development environment.

## Features

### Authentication and Authorization

- User registration and login
- Email verification
- Password recovery and reset
- JWT access and refresh tokens
- Server-side session management
- HttpOnly cookies
- Google and 42 OAuth integration
- Profile-based access control

### User Profiles

- Profile creation and editing
- Gender and sexual preference management
- Interest management
- Photo upload and management
- Primary profile picture selection
- Location search and geocoding

### User Interactions

Currently developed in the `feat/m2-profile` branch:

- Likes and mutual connections
- Profile visits
- User blocking and unblocking
- Fake-account reporting
- Pagination for interaction lists

### Upcoming Features

- User discovery and recommendations
- Advanced filtering and sorting
- Fame rating
- Real-time messaging
- Notifications

## Project Structure

```text
Matcha/
├── back/
│   ├── app/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── users/
│   │   └── discovery/
│   ├── docs/
│   ├── Dockerfile
│   └── requirements.txt
├── front/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
├── planning/
├── study/
├── compose.yaml
└── .env.example
```

## Getting Started

### Prerequisites

- Git
- Docker
- Docker Compose

### Installation

Clone the repository:

```bash
git clone https://github.com/daeunki2/Matcha.git
cd Matcha
```

Create the environment configuration:

```bash
cp .env.example .env
```

Configure the required environment variables, including database
credentials, application secrets, SMTP settings, and OAuth credentials.

Build and start the application:

```bash
docker compose up --build -d
```

### Service URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:8080 |
| Backend | http://localhost:5001 |
| API Documentation | http://localhost:5001/docs |
| Backend Health Check | http://localhost:5001/health |

Stop the application:

```bash
docker compose down
```

The current configuration is intended for local development.
Some authentication features require valid external service credentials.

## API Documentation

The REST API is documented using OpenAPI and Swagger UI.

After starting the application, visit:

http://localhost:5001/docs

The OpenAPI specifications are available in `back/docs/`.

## Team and Contributions

Matcha is a collaborative project with separate frontend
and backend responsibilities.

### [daeunki2](https://github.com/daeunki2) — Backend Development

- Backend architecture and REST API design
- PostgreSQL database schema design
- Authentication and authorization
- JWT and OAuth integration
- User profile and interaction logic
- API documentation and frontend integration
- Docker-based development environment

### Frontend Development

- Angular application architecture
- User interface and frontend components
- API integration and client-side application logic

## Design and Planning

[Initial Figma Prototype](https://hope-item-44221151.figma.site)

The project follows an iterative development process with regular
team discussions, code reviews, and API contract coordination.

## Development Status

Matcha is an ongoing educational project.

Features may differ between the main branch and active development
branches. Production deployment, security hardening, integration
testing, and additional features remain part of the development process.

