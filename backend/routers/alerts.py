from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from config import settings
from database.connection import get_db
from schemas import AlertsOut, WeeklyDigestOut, DigestSendRequest, DigestSendResponse, AlertHistoryOut
from services.alerts_service import generate_cash_flow_alerts, persist_alerts, get_alert_history
from services.digest_service import build_weekly_digest
from services.email_service import send_digest_email

router = APIRouter(tags=["alerts"])


@router.get("/alerts/{account_id}", response_model=AlertsOut)
def get_alerts(
    account_id: str,
    threshold: Optional[float] = Query(default=None),
    persist: bool = Query(default=True),
    db: Session = Depends(get_db),
):
    payload = generate_cash_flow_alerts(db, account_id, threshold)
    if persist:
        persist_alerts(db, account_id, payload)
    return AlertsOut(**payload)


@router.get("/alerts/{account_id}/history", response_model=AlertHistoryOut)
def alert_history(
    account_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    return AlertHistoryOut(
        account_id=account_id,
        history=get_alert_history(db, account_id, limit),
    )


@router.get("/alerts/{account_id}/digest-preview", response_model=WeeklyDigestOut)
def digest_preview(
    account_id: str,
    threshold: Optional[float] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Preview Monday-morning digest email content."""
    payload = build_weekly_digest(db, account_id, threshold)
    payload["sendgrid_configured"] = settings.sendgrid_configured
    return WeeklyDigestOut(**payload)


@router.post("/alerts/{account_id}/digest-send", response_model=DigestSendResponse)
def digest_send(
    account_id: str,
    body: DigestSendRequest,
    db: Session = Depends(get_db),
):
    """Send weekly digest email via SendGrid."""
    digest = build_weekly_digest(db, account_id, body.threshold)
    result = send_digest_email(body.email.strip(), digest["subject"], digest["preview_text"])
    return DigestSendResponse(**result)
