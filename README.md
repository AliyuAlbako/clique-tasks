# Clique Tasks

A secure, responsive, full-stack to-do list web application built by **Smart Clique** for the **ATF AI Challenge 2026 Team Warmup**.

Clique Tasks helps people organise personal work into named lists, manage individual tasks, and keep their data available across browsers and devices.

## Required capabilities

This project is being developed against the official ATF Warmup Exercise Brief.

- Account registration, login and logout.
- Persistent authenticated sessions and protected list access.
- Create, rename and delete personal lists.
- Add, edit, complete, reopen and delete tasks.
- Show each list's number of open tasks.
- Persist lists and tasks on the server.
- Enforce ownership checks so users cannot read or modify another user's data.
- Responsive interface for mobile and desktop.

## Planned technology

The implementation stack will be confirmed in the project setup. The current working direction is:

- Frontend: React
- Backend: Python / FastAPI
- Database: PostgreSQL
- Version control: Git and GitHub

## Repository structure

```text
clique-tasks/
├── frontend/          # Web client
├── backend/           # API, authentication and business logic
├── docs/              # Architecture and project documentation
├── tests/             # Automated tests
├── .gitignore
└── README.md
```

## Local development

Setup instructions will be added when the frontend, backend and database configuration are in place.

## Security notes

- Passwords must be hashed; plaintext passwords must never be stored.
- Secrets and credentials must stay out of source control.
- All list and task operations must enforce server-side ownership checks.
- The deployed application must use HTTPS.

## Testing and judging

Before submission, the team will verify the complete sign-up-to-task workflow, session persistence, list and task CRUD operations, cross-device persistence, and user-to-user data isolation.

A dedicated test account with at least one list containing both completed and open tasks will be provided for judges through the ATF submission portal. Do not commit test-account passwords or other secrets to this repository.

## Team

**Smart Clique** — ATF AI Challenge 2026.
