
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


# Locate the backend directory
BACKEND_DIR = Path(__file__).resolve().parents[2]

# Locate the .env file
ENV_FILE = BACKEND_DIR / ".env"


class Settings(BaseSettings):

    # --------------------------------
    # Application settings
    # --------------------------------
    app_name: str = "FarmDirect API"
    app_version: str = "1.0.0"
    debug: bool = False

    # --------------------------------
    # Database settings
    # --------------------------------
    db_host: str
    db_port: int = 3306
    db_user: str
    db_password: str
    db_name: str

    # --------------------------------
    # JWT security settings
    # --------------------------------
    jwt_secret_key: str = Field(min_length=32)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(
        default=30,
        gt=0
    )

    # --------------------------------
    # Email verification settings
    # --------------------------------
    email_verification_token_expire_minutes: int = Field(
        default=1440,
        gt=0
    )

    # --------------------------------
    # SMTP email settings
    # --------------------------------
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_from_email: str | None = None
    smtp_from_name: str = "FarmDirect"

    # --------------------------------
    # Frontend settings
    # --------------------------------
    frontend_base_url: str = "http://localhost:5173"

    # --------------------------------
    # Environment configuration
    # --------------------------------
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )


# Create one reusable settings object
settings = Settings()
