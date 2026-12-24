
import smtplib
import ssl

from email.message import EmailMessage
from email.utils import formataddr
from urllib.parse import urlencode

from app.core.config import settings


# Send an already-built EmailMessage through the configured SMTP server.
# Single shared SMTP implementation used by all outgoing mail.
def _send_email_message(message: EmailMessage) -> None:
    if not settings.smtp_username:
        raise RuntimeError("SMTP username is not configured")
    if not settings.smtp_password:
        raise RuntimeError("SMTP password is not configured")

    sender_email = settings.smtp_from_email or settings.smtp_username
    context = ssl.create_default_context()

    with smtplib.SMTP(
        settings.smtp_host,
        settings.smtp_port,
        timeout=20
    ) as server:
        server.ehlo()
        server.starttls(context=context)
        server.ehlo()
        server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(message, from_addr=sender_email)


# Create the email verification message
def build_verification_email(
    to_email: str,
    verification_token: str
) -> EmailMessage:

    # Check email configuration
    if not settings.smtp_username:
        raise RuntimeError("SMTP username is not configured")

    if not settings.smtp_password:
        raise RuntimeError("SMTP password is not configured")

    sender_email = settings.smtp_from_email or settings.smtp_username

    # Construct the frontend verification URL
    query_string = urlencode({
        "token": verification_token
    })

    verification_url = (
        f"{settings.frontend_base_url.rstrip('/')}"
        f"/verify-email?{query_string}"
    )

    # Create the email message
    message = EmailMessage()

    message["Subject"] = "Verify Your FarmDirect Account"

    message["From"] = formataddr((
        settings.smtp_from_name,
        sender_email
    ))

    message["To"] = to_email

    # Plain text email content
    message.set_content(
        f"""
Hello,

Thank you for registering with FarmDirect!

Please verify your email address by opening the link below:

{verification_url}

This verification link expires in
{settings.email_verification_token_expire_minutes} minutes.

If you did not create this account, please ignore this email.

Regards,
FarmDirect Team
"""
    )

    # HTML email content
    html_content = f"""
    <html>
        <body>
            <h2>Welcome to FarmDirect!</h2>

            <p>Thank you for registering with FarmDirect.</p>

            <p>Please verify your email address by clicking below:</p>

            <p>
                <a href="{verification_url}">
                    Verify My Email
                </a>
            </p>

            <p>
                This verification link expires in
                {settings.email_verification_token_expire_minutes}
                minutes.
            </p>

            <p>Regards,<br>FarmDirect Team</p>
        </body>
    </html>
    """

    message.add_alternative(
        html_content,
        subtype="html"
    )

    return message


# Send the verification email through SMTP (reuses the shared SMTP sender)
def send_verification_email(
    to_email: str,
    verification_token: str
) -> None:

    message = build_verification_email(
        to_email,
        verification_token
    )

    _send_email_message(message)


# Create the contact-support message
def build_contact_email(
    name: str,
    email: str,
    subject: str,
    message: str
) -> EmailMessage:
    if not settings.smtp_username:
        raise RuntimeError("SMTP username is not configured")
    if not settings.smtp_password:
        raise RuntimeError("SMTP password is not configured")

    sender_email = settings.smtp_from_email or settings.smtp_username

    contact_message = EmailMessage()
    contact_message["Subject"] = f"FarmDirect support: {subject}"
    contact_message["From"] = formataddr((settings.smtp_from_name, sender_email))
    contact_message["To"] = settings.smtp_from_email or sender_email
    contact_message["Reply-To"] = email

    contact_message.set_content(
        f"""
Hello FarmDirect Support,

You have received a new contact message from a visitor.

Name: {name}
Email: {email}
Subject: {subject}

Message:
{message}
"""
    )

    html_content = f"""
    <html>
        <body>
            <h2>New FarmDirect support message</h2>
            <p><strong>Name:</strong> {name}</p>
            <p><strong>Email:</strong> {email}</p>
            <p><strong>Subject:</strong> {subject}</p>
            <p><strong>Message:</strong></p>
            <p>{message}</p>
        </body>
    </html>
    """

    contact_message.add_alternative(html_content, subtype="html")

    return contact_message


# Send a contact-support email through SMTP (reuses the shared SMTP sender).
def send_contact_email(
    name: str,
    email: str,
    subject: str,
    message: str
) -> None:
    contact_message = build_contact_email(name, email, subject, message)
    _send_email_message(contact_message)
