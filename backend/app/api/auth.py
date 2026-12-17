
from app.core.config import settings
from typing import Annotated

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    status,
)
from sqlalchemy.orm import Session

from app.database import get_db

from app.schemas.user import UserCreate, UserResponse
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    EmailVerificationRequest,
    ResendVerificationRequest,
)

from app.services.auth_service import (
    register_user,
    authenticate_user,
    verify_user_email,
    resend_verification_token,
)

from app.utils.email_service import send_verification_email


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# Database session dependency
DatabaseSession = Annotated[Session, Depends(get_db)]


# 1. User registration
@router.post(
    "/register",
    status_code=status.HTTP_201_CREATED
)
def register(
    user_data: UserCreate,
    background_tasks: BackgroundTasks,
    db: DatabaseSession,
):
    try:
        user, verification_token = register_user(
            db,
            user_data
        )

        # Send verification email in the background
        background_tasks.add_task(
            send_verification_email,
            user.email,
            verification_token
        )

        # Prepare registration response
        response = {
            "message": "Registration successful. Please verify your email.",
            "user": UserResponse.model_validate(user)
        }

        # Show the token only during local development
        if settings.debug:
            response["verification_token"] = verification_token

        return response

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error)
        )


# 2. User login
@router.post(
    "/login",
    response_model=TokenResponse
)
def login(
    login_data: LoginRequest,
    db: DatabaseSession,
):
    try:
        user, access_token = authenticate_user(
            db,
            login_data.email,
            login_data.password
        )

        return TokenResponse(
            access_token=access_token
        )

    except ValueError as error:

        if str(error) == "Please verify your email before logging in":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=str(error)
            )

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )


# 3. Verify email address
@router.post(
    "/verify-email"
)
def verify_email(
    verification_data: EmailVerificationRequest,
    db: DatabaseSession,
):
    try:
        user = verify_user_email(
            db,
            verification_data.token
        )

        return {
            "message": "Email verified successfully!",
            "user": UserResponse.model_validate(user)
        }

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )


# 4. Resend verification email
@router.post(
    "/resend-verification"
)
def resend_verification(
    request_data: ResendVerificationRequest,
    background_tasks: BackgroundTasks,
    db: DatabaseSession,
):

    result = resend_verification_token(
        db,
        request_data.email
    )

    if result is not None:
        user, verification_token = result

        background_tasks.add_task(
            send_verification_email,
            user.email,
            verification_token
        )

    # Prepare a generic response
    response = {
        "message": (
            "If an active, unverified account exists for this email, "
            "a verification email will be sent."
        )
    }

    # Show the token only during local development
    if result is not None and settings.debug:
        response["verification_token"] = result[1]

    return response
