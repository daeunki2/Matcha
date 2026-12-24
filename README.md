
# Matcha

A full-stack dating platform built with Python, Flask, Angular,
and PostgreSQL.

> 42 Paris · Team project · In development

## Tech Stack

- **Frontend:** Angular, TypeScript
- **Backend:** Python, Flask
- **Database:** PostgreSQL
- **Infrastructure:** Docker Compose
- **API:** REST, OpenAPI, Swagger

## Features

- Authentication and OAuth integration
- User profiles and photo management
- Interests and geolocation
- Likes, mutual connections, and profile visits
- User blocking and reporting

Discovery, recommendations, and real-time communication
are planned features. User interactions are currently
developed in `feat/m2-profile`.

## Architecture

```mermaid
flowchart LR
    A[Angular] -->|REST API| B[Flask]
    B --> C[(PostgreSQL)]
```

## Getting Started

```bash
git clone https://github.com/daeunki2/Matcha.git
cd Matcha
cp .env.example .env
docker compose up --build -d
```

Configure `.env` before starting the application.

- Frontend: http://localhost:8080
- Backend: http://localhost:5001
- API documentation: http://localhost:5001/docs

## Contributions

- [daeunki2](https://github.com/daeunki2) — Backend, database, API design
- [shell02] — Frontend, UI/UX, API integration

## Design

[Initial Figma Prototype](https://hope-item-44221151.figma.site)
