from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from database.models import ShareLink
from services.alerts_service import generate_cash_flow_alerts
from services.forecasting import generate_forecast


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def create_share_link(
    db: Session,
    account_id: str,
    label: str = "Accountant view",
    expires_days: int = 7,
) -> dict:
    token = secrets.token_urlsafe(24)
    expires = _utcnow() + timedelta(days=max(1, min(expires_days, 30)))
    db.add(
        ShareLink(
            token=token,
            account_id=account_id,
            label=label.strip() or "Accountant view",
            expires_at=expires,
        )
    )
    db.commit()
    return {
        "token": token,
        "account_id": account_id,
        "label": label,
        "expires_at": expires.isoformat(),
        "share_path": f"/share/{token}",
    }


def get_shared_report(db: Session, token: str) -> dict:
    row = db.query(ShareLink).filter(ShareLink.token == token).first()
    if not row:
        raise HTTPException(status_code=404, detail="Share link not found or expired")
    expires = row.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < _utcnow():
        raise HTTPException(status_code=410, detail="Share link has expired")

    forecast = generate_forecast(db, row.account_id)
    alerts = generate_cash_flow_alerts(db, row.account_id)

    return {
        "label": row.label,
        "account_id": row.account_id,
        "expires_at": expires.isoformat(),
        "forecast": {
            "current_balance": forecast["current_balance"],
            "projected_runway_days": forecast["projected_runway_days"],
            "income_30d": forecast["income_30d"],
            "expenses_30d": forecast["expenses_30d"],
            "model": forecast.get("model"),
            "model_label": forecast.get("model_label"),
            "confidence": forecast.get("confidence"),
            "forecast": forecast["forecast"][:30],
        },
        "alerts": alerts,
    }
