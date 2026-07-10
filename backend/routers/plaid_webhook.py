from typing import Any

from fastapi import APIRouter, Request

router = APIRouter(prefix="/plaid", tags=["plaid-webhook"])


@router.post("/webhook")
async def plaid_webhook(request: Request) -> dict[str, Any]:
    """
    Plaid webhook stub — accepts TRANSACTIONS / ITEM events and returns 200.
    Wire to trigger background sync in production.
    """
    try:
        payload = await request.json()
    except Exception:
        payload = {}
    webhook_type = payload.get("webhook_type", "UNKNOWN")
    webhook_code = payload.get("webhook_code", "UNKNOWN")
    return {
        "received": True,
        "webhook_type": webhook_type,
        "webhook_code": webhook_code,
        "message": "Webhook acknowledged (stub — no auto-sync triggered)",
    }
