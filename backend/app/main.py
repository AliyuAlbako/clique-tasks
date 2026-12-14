
from fastapi import FastAPI
from sqlalchemy import text

from app.db.session import engine
from app.routers.auth import router as auth_router
from app.routers.lists import router as lists_router
from app.routers.tasks import router as tasks_router
from fastapi.middleware.cors import CORSMiddleware
import logging

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Clique Tasks API",
    description="A personal task and list management API",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://clique-tasks-frontend.vercel.app",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {
        "message": "Welcome to Clique Tasks API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/health/database")
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"database": "connected"}

    except Exception:
        logger.exception("DATABASE CONNECTION FAILED")
        return {"database": "disconnected"}

app.include_router(
    auth_router,
    prefix="/api/auth",
    tags=["Authentication"],
)


app.include_router(
    lists_router,
    prefix="/api/lists",
    tags=["Task Lists"],
)


app.include_router(
    tasks_router,
    prefix="/api",
    tags=["Tasks"],
)