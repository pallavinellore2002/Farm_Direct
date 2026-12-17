
from app.utils.email_service import send_verification_email

# Enter the email address where you want to receive the test email
recipient_email = "pallavinellore2002@gmail.com"

# Temporary token for testing email delivery
test_token = "farmdirect-test-token-123"

try:
    send_verification_email(
        recipient_email,
        test_token
    )

    print("Email sent successfully!")
    print("Recipient:", recipient_email)

except Exception as error:
    print("Email sending failed!")
    print("Error:", error)
