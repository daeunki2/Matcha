
# Matcha

A location-aware dating platform built from scratch at 42 Paris.

**Python · Flask · PostgreSQL · Angular · TypeScript**

> Currently in development

[Design Prototype](https://hope-item-44221151.figma.site) · [Development Branch](https://github.com/daeunki2/Matcha/tree/feat/m2-profile)

---

## Overview

Matcha explores the engineering behind a dating platform: user identity,
profile discovery, mutual connections, and real-time communication.

The project focuses on building these systems from scratch, understanding
the trade-offs behind each technical decision, and defining a consistent
API contract between the frontend and backend.

## Engineering

| Domain | Implementation |
|---|---|
| Authentication | JWT, server-side sessions, OAuth 2.0 |
| Data | PostgreSQL, raw SQL, Psycopg |
| User management | Profiles, interests, photo storage, geolocation |
| Interactions | Likes, mutual connections, visits, blocking |
| API | Flask Blueprint, REST, OpenAPI |
| Infrastructure | Docker Compose, persistent volumes |

User interactions are being developed in `feat/m2-profile`.
Discovery, recommendations, messaging, and notifications are planned.

## Getting Started

```bash
git clone https://github.com/daeunki2/Matcha.git
cd Matcha
cp .env.example .env
```

Configure the environment variables, then start the services:

```bash
docker compose up --build -d
```

| Application | Address |
|---|---|
| Web application | http://localhost:8080 |
| API documentation | http://localhost:5001/docs |

## Team

| Developer | Responsibility |
|---|---|
| [daeunki2](https://github.com/daeunki2) | Backend, database, API architecture |
| shell02 | Frontend, UI/UX, API integration |

---

Built at École 42 Paris.

