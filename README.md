# Clique Tasks

Clique Tasks is a responsive, full-stack to-do list web application built by **Smart Clique** for the **ATF AI Challenge 2026 Team Warmup**.

It helps users organise work into personal lists, manage individual tasks, and keep their information available across sessions and devices. Each user's lists and tasks are protected by server-side ownership checks.

## Live application

- **Frontend:** https://clique-tasks-frontend.vercel.app/
- **Backend API:** https://clique-tasks.vercel.app/
- **API documentation:** https://clique-tasks.vercel.app/docs
- **Database health:** https://clique-tasks.vercel.app/health/database
- **Source code:** https://github.com/AliyuAlbako/clique-tasks

## Features

- User registration, login and logout.
- Protected dashboard and authenticated API access.
- Persistent authentication using short-lived access tokens and an HTTP-only refresh-token cookie.
- Create, view, rename and delete personal task lists.
- Create, edit, complete, reopen and delete tasks.
- Display task progress, including open-task counts.
- Store user, list and task records in PostgreSQL.
- Enforce user ownership on list and task operations.
- Responsive interface for desktop and mobile screens.

## Technology and hosting

| Area | Technology / service |
|---|---|
| Frontend | React, Vite, React Router, Axios |
| Backend | Python, FastAPI |
| ORM and migrations | SQLAlchemy, Alembic |
| Database | PostgreSQL |
| Database hosting | Supabase |
| Frontend and API hosting | Vercel (separate frontend and backend projects) |
| Source control | Git and GitHub |

## Repository structure

```text
clique-tasks/
├── frontend/              # React + Vite application
│   └── src/
├── backend/               # FastAPI application
│   ├── app/
│   │   ├── core/           # Configuration and authentication utilities
│   │   ├── db/             # Database connection and base
│   │   ├── models/         # SQLAlchemy models
│   │   ├── routers/        # Authentication, lists and tasks APIs
│   │   └── schemas/        # Request and response schemas
│   ├── migrations/         # Alembic migrations
│   ├── alembic.ini
│   └── pyproject.toml
└── README.md
```

## Run locally

### Prerequisites

- Python 3.12 or later
- Node.js and npm
- PostgreSQL (local PostgreSQL or a Supabase database)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/AliyuAlbako/clique-tasks.git
cd clique-tasks
```

### 2. Configure and run the backend

Open a terminal in the `backend` directory:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux**
```bash
source .venv/bin/activate
```

Install the backend project and its dependencies:

```bash
python -m pip install --upgrade pip
python -m pip install -e .
```

Create a file named `.env` inside `backend/` and provide your own database credentials and secret:

```env
DATABASE_USER=your_database_user
DATABASE_PASSWORD=your_database_password
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=clique_tasks
SECRET_KEY=replace_with_a_long_random_secret
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7
COOKIE_SECURE=false
```

For the deployed HTTPS backend, set `COOKIE_SECURE=true` in the backend hosting environment. This ensures the HTTP-only refresh-token cookie is only sent over HTTPS.

Create the PostgreSQL database named `clique_tasks` (or update the environment values to match your database), then run the migrations:

```bash
alembic upgrade head
```

Start the API:

```bash
uvicorn app.main:app --reload
```

The API will be available at http://localhost:8000 and its interactive documentation at http://localhost:8000/docs.

### 3. Configure and run the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
```

The frontend defaults to the local API at `http://localhost:8000`. To override it, create `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000
```

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/refresh` | Refresh an access token |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/auth/me` | Get the authenticated user |
| GET / POST | `/api/lists/` | List or create task lists |
| GET / PATCH / DELETE | `/api/lists/{list_id}` | Read, rename or delete a list |
| GET / POST | `/api/lists/{list_id}/tasks` | List or create tasks |
| PATCH | `/api/{task_id}` | Edit a task |
| PATCH | `/api/{task_id}/complete` | Mark a task complete |
| PATCH | `/api/{task_id}/reopen` | Reopen a completed task |
| DELETE | `/api/{task_id}` | Delete a task |

All list and task endpoints require authentication and enforce ownership on the server.

## Testing and judge access

A dedicated test account will be supplied separately in the ATF submission portal. It should contain at least one task list with a mixture of completed and open tasks so judges can explore the application immediately.

For security, test credentials are intentionally not stored in this public repository. The team should verify that the submitted account can sign in and that its sample list and tasks are present before submission.

The deployed API health endpoint is available at https://clique-tasks.vercel.app/health/database.

## Known limitations

- The database uses Supabase's free tier; a project may pause after a period of inactivity. If that happens, allow it to resume before testing the application.
- The project is deployed as separate Vercel frontend and backend applications.
- Automated test coverage is not currently documented in this repository; the main user flows should be manually verified before judging.

## Security

- Passwords are stored as hashes, not plaintext.
- Database credentials and signing secrets belong in environment variables and must not be committed.
- Refresh tokens are handled using an HTTP-only cookie.
- List and task ownership is checked by the backend.
- The deployed frontend and API are served over HTTPS.

## Team

**Smart Clique** — ATF AI Challenge 2026.
