from __future__ import annotations

"""
Twilio SMS and Slack webhook stubs for alert dispatch.
# TWILIO: wire twilio.rest.Client when TWILIO_* env vars are set.
# SLACK: POST to incoming webhook URL when SLACK_WEBHOOK_URL is set.
"""

from config import settings


def send_sms_stub(to_phone: str, message: str) -> dict:
    to_phone = to_phone.strip()
    if not to_phone:
        return {"sent": False, "message": "Phone number is required"}
    if not settings.twilio_configured:
        return {
            "sent": False,
            "message": (
                "Twilio not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, "
                "and TWILIO_FROM_NUMBER in backend/.env"
            ),
            "preview": message[:160],
        }
    # Stub: real integration would call Twilio REST API here.
    return {
        "sent": True,
        "message": f"SMS stub sent to {to_phone} (configure Twilio for live delivery)",
        "preview": message[:160],
    }


def send_slack_stub(message: str) -> dict:
    message = message.strip()
    if not message:
        return {"sent": False, "message": "Message is required"}
    if not settings.slack_configured:
        return {
            "sent": False,
            "message": "Slack not configured. Set SLACK_WEBHOOK_URL in backend/.env",
            "preview": message[:200],
        }
    # Stub: real integration would POST to settings.slack_webhook_url.
    return {
        "sent": True,
        "message": "Slack stub notification queued (configure webhook for live delivery)",
        "preview": message[:200],
    }
