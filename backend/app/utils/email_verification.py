
import hashlib
import hmac
import secrets

from datetime import datetime, timedelta, timezone

from app.core.config import settings


# Generate a secure random verification token
def generate_verification_token() -> str:
    return secrets.token_urlsafe(32)


# Convert the original token into a SHA-256 hash
def hash_verification_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


# Verify the original token against the stored hash
def verify_verification_token(
    token: str,
    stored_hash: str
) -> bool:

    generated_hash = hash_verification_token(token)

    return hmac.compare_digest(
        generated_hash,
        stored_hash
    )


# Calculate the token expiration time
def get_verification_token_expiry() -> datetime:

    current_time = datetime.now(timezone.utc).replace(tzinfo=None)

    expiry_time = current_time + timedelta(
        minutes=settings.email_verification_token_expire_minutes
    )

    return expiry_time


# Check whether a verification token is still usable
def is_verification_token_valid(
    expires_at: datetime,
    used_at: datetime | None
) -> bool:

    current_time = datetime.now(timezone.utc).replace(tzinfo=None)

    return used_at is None and expires_at > current_time
