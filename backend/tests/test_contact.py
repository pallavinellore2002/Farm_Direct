"""Backend tests for the Contact Support endpoint.

Covers:
- valid submission (honest delivered response; if SMTP unavailable -> honest 503)
- missing required fields (422)
- invalid email (422)
- excessively long inputs (422)
- email delivery failure (honest 503, no leaked details)
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.utils import email_service

client = TestClient(app)


def _valid_payload():
    return {
        "name": "Test User",
        "email": "test@example.com",
        "subject": "Hello support",
        "message": "This is a test message for the contact endpoint.",
    }


def test_contact_missing_fields_422():
    r = client.post("/api/v1/contact/support", json={})
    assert r.status_code == 422


def test_contact_invalid_email_422():
    r = client.post(
        "/api/v1/contact/support",
        json={**_valid_payload(), "email": "not-an-email"},
    )
    assert r.status_code == 422


def test_contact_excessive_length_422():
    r = client.post(
        "/api/v1/contact/support",
        json={**_valid_payload(), "name": "A" * 200},
    )
    assert r.status_code == 422
    r2 = client.post(
        "/api/v1/contact/support",
        json={**_valid_payload(), "message": "B" * 6000},
    )
    assert r2.status_code == 422


def test_contact_valid_delivery_or_honest_failure(monkeypatch):
    # Success path when SMTP works, or an honest 503 when it does not.
    # We assert the endpoint never claims delivery unless the send succeeded.
    def fake_send_ok(*args, **kwargs):
        return None

    monkeypatch.setattr(email_service, "send_contact_email", fake_send_ok)
    # The router imported send_contact_email directly; patch that reference too.
    import app.api.contact as contact_module

    monkeypatch.setattr(contact_module, "send_contact_email", fake_send_ok)
    r = client.post("/api/v1/contact/support", json=_valid_payload())
    assert r.status_code == 200
    body = r.json()
    assert body["delivered"] is True
    assert "sent" in body["message"].lower()


def test_contact_delivery_failure_honest_503(monkeypatch):
    import app.api.contact as contact_module

    def fake_send_fail(*args, **kwargs):
        raise RuntimeError("SMTP boom")

    monkeypatch.setattr(contact_module, "send_contact_email", fake_send_fail)
    r = client.post("/api/v1/contact/support", json=_valid_payload())
    # Honest failure: not 200 with delivered true, no internal details leaked.
    assert r.status_code == 503
    detail = r.json().get("detail", "")
    assert "delivered" in detail.lower() or "unavailable" in detail.lower()
    assert "SMTP" not in detail
    assert "boom" not in detail
