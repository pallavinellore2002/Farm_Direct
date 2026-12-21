
from datetime import datetime, timezone

from sqlalchemy import select, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.email_verification_token import EmailVerificationToken
from app.models.farmer_profile import FarmerProfile

from app.schemas.user import UserCreate

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.core.config import settings

from app.utils.email_verification import (
    generate_verification_token,
    hash_verification_token,
    get_verification_token_expiry,
    is_verification_token_valid,
)


# Get the current UTC time as a naive datetime for MySQL DATETIME
def get_current_utc_time() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


# Register a new customer or farmer
def register_user(db: Session, user_data: UserCreate) -> tuple[User, str | None]:

    normalized_email = str(user_data.email).strip().lower()

    # Check whether the email already exists
    existing_user = db.scalar(
        select(User).where(
            or_(
                User.email == normalized_email,
                User.normalized_email == normalized_email
            )
        )
    )

    if existing_user:
        raise ValueError("An account with this email already exists")

    # Hash the user's password
    hashed_password = hash_password(user_data.password)

    # Create the user object
    new_user = User(
        name=user_data.name.strip(),
        email=normalized_email,
        normalized_email=normalized_email,
        phone_number=user_data.phone_number.strip(),
        password_hash=hashed_password,
        role=user_data.role,
    )

    try:
        # Save the user temporarily to obtain its database ID
        db.add(new_user)
        db.flush()

        # A farmer needs an ownership profile before creating products.  The
        # existing schema requires a name and location, so registration uses a
        # neutral placeholder that can be updated during farmer onboarding.
        if new_user.role == "FARMER":
            db.add(FarmerProfile(
                user_id=new_user.id,
                farm_name=f"{new_user.name}'s Farm",
                location="Not specified",
            ))

        # Legacy verification data is created only when explicitly enabled.
        # Development registrations neither create tokens nor send email.
        verification_token = None
        if settings.require_email_verification:
            verification_token = generate_verification_token()
            db.add(EmailVerificationToken(
                user_id=new_user.id,
                token_hash=hash_verification_token(verification_token),
                expires_at=get_verification_token_expiry(),
            ))

        # Save user and verification token together
        db.commit()

        db.refresh(new_user)

        return new_user, verification_token

    except IntegrityError as error:
        db.rollback()
        raise ValueError(
            "An account with this email already exists"
        ) from error

    except Exception:
        db.rollback()
        raise


# Verify a user's email address
def verify_user_email(
    db: Session,
    verification_token: str
) -> User:

    token_hash = hash_verification_token(verification_token)

    try:
        # Find and lock the matching token record
        token_record = db.scalar(
            select(EmailVerificationToken)
            .where(EmailVerificationToken.token_hash == token_hash)
            .with_for_update()
        )

        if token_record is None:
            raise ValueError("Invalid verification token")

        # Check expiry and whether the token was already used
        if not is_verification_token_valid(
            token_record.expires_at,
            token_record.used_at
        ):
            raise ValueError("Verification token is expired or already used")

        # Retrieve and lock the associated user
        user = db.scalar(
            select(User)
            .where(User.id == token_record.user_id)
            .with_for_update()
        )

        if user is None or not user.is_active:
            raise ValueError("User account is unavailable")

        if user.email_verified_at is not None:
            raise ValueError("Email address is already verified")

        current_time = get_current_utc_time()

        # Mark the email as verified
        user.email_verified_at = current_time

        # Mark the verification token as used
        token_record.used_at = current_time

        db.commit()
        db.refresh(user)

        return user

    except Exception:
        db.rollback()
        raise


# Authenticate a user and generate a JWT token
def authenticate_user(
    db: Session,
    email: str,
    password: str
) -> tuple[User, str]:

    normalized_email = email.strip().lower()

    # Find the user using the normalized email
    user = db.scalar(
        select(User).where(
            User.normalized_email == normalized_email
        )
    )

    # Check whether the account exists and is active
    if user is None or not user.is_active:
        raise ValueError("Invalid email or password")

    # Verify the entered password against the stored hash
    if not verify_password(password, user.password_hash):
        raise ValueError("Invalid email or password")

    # Verification is intentionally opt-in for local development.  The legacy
    # verification endpoints/tables remain intact so this can be restored via
    # REQUIRE_EMAIL_VERIFICATION=true without a schema rollback.
    if settings.require_email_verification and user.email_verified_at is None:
        raise ValueError("Please verify your email before logging in")

    # Generate the JWT access token
    access_token = create_access_token(
        subject=str(user.id)
    )

    return user, access_token


# Generate and store a new email verification token
def resend_verification_token(
    db: Session,
    email: str
) -> tuple[User, str] | None:

    normalized_email = email.strip().lower()

    try:
        # Find and lock the user account
        user = db.scalar(
            select(User)
            .where(User.normalized_email == normalized_email)
            .with_for_update()
        )

        # Do not reveal whether an email address is registered
        if user is None or not user.is_active:
            return None

        # No new verification email is needed for verified users
        if user.email_verified_at is not None:
            return None

        current_time = get_current_utc_time()

        # Invalidate previous unused verification tokens
        db.query(EmailVerificationToken).filter(
            EmailVerificationToken.user_id == user.id,
            EmailVerificationToken.used_at.is_(None)
        ).update(
            {"used_at": current_time},
            synchronize_session=False
        )

        # Generate a fresh verification token
        verification_token = generate_verification_token()

        # Store only its hash
        new_token_record = EmailVerificationToken(
            user_id=user.id,
            token_hash=hash_verification_token(verification_token),
            expires_at=get_verification_token_expiry(),
        )

        db.add(new_token_record)
        db.commit()

        db.refresh(user)

        return user, verification_token

    except Exception:
        db.rollback()
        raise
