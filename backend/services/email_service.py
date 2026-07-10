"""SendGrid email delivery for weekly digest."""

from __future__ import annotations

import json
import urllib.error
import urllib.request

from config import settings


def sendgrid_configured() -> bool:
    return bool(settings.sendgrid_api_key and settings.sendgrid_from_email)


def send_digest_email(to_email: str, subject: str, body: str) -> dict:
    if not sendgrid_configured():
        return {
            "sent": False,
            "message": "SendGrid not configured. Add SENDGRID_API_KEY and SENDGRID_FROM_EMAIL to backend/.env",
        }

    payload = {
        "personalizations": [{"to": [{"email": to_email}]}],
        "from": {"email": settings.sendgrid_from_email, "name": "Flowcast"},
        "subject": subject,
        "content": [{"type": "text/plain", "value": body}],
    }

    req = urllib.request.Request(
        "https://api.sendgrid.com/v3/mail/send",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.sendgrid_api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status in (200, 202):
                return {"sent": True, "message": f"Digest sent to {to_email}"}
            return {"sent": False, "message": f"SendGrid returned status {resp.status}"}
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")[:200]
        return {"sent": False, "message": f"SendGrid error: {e.code} {detail}"}
    except Exception as e:
        return {"sent": False, "message": str(e)}
