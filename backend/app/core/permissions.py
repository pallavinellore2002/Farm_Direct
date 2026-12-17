
from typing import Annotated, Callable

from fastapi import Depends, HTTPException, status

from app.core.dependencies import CurrentUser
from app.models.user import User


def require_role(*allowed_roles: str) -> Callable:

    def role_checker(current_user: CurrentUser) -> User:

        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action"
            )

        return current_user

    return role_checker


# Only customers can access these endpoints
CurrentCustomer = Annotated[
    User,
    Depends(require_role("CUSTOMER"))
]


# Only farmers can access these endpoints
CurrentFarmer = Annotated[
    User,
    Depends(require_role("FARMER"))
]


# Both customers and farmers can access these endpoints
AuthenticatedUser = Annotated[
    User,
    Depends(require_role("CUSTOMER", "FARMER"))
]
