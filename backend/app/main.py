
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine
from app.api.auth import router as auth_router


app = FastAPI(
    title="FarmDirect API",
    description="Backend API for the FarmDirect platform",
    version="1.0.0"
)


# Configure CORS to allow React frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Include authentication API routes
app.include_router(
    auth_router,
    prefix="/api/v1"
)


# Root endpoint
@app.get("/")
def read_root():
    return {
        "message": "Welcome to FarmDirect API",
        "status": "running"
    }


# Database health check
@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )
