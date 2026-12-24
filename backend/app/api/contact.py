import logging

from fastapi import APIRouter, HTTPException, status

from app.schemas.contact import ContactSupportRequest, ContactSupportResponse
from app.utils.email_service import send_contact_email

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/contact", tags=["Contact Support"])


@router.post(
    "/support",
    response_model=ContactSupportResponse,
)
def submit_contact_support(request: ContactSupportRequest):
    try:
        send_contact_email(
            request.name,
            request.email,
            request.subject,
            request.message,
        )
        return ContactSupportResponse(
            message="Thank you for contacting FarmDirect Support. Your message has been sent.",
            delivered=True,
        )
    except Exception:
        # Do not leak internal exception details or SMTP credentials.
        logger.warning("Contact support email delivery failed", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Your message could not be delivered because email delivery is "
                "currently unavailable. Please try again later."
            ),
        )
