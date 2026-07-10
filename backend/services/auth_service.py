from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

from typing import Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session

from config import settings
from database.models import UserSession


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def create_session(
    db: Session,
    *,
    email: str,
    name: str,
    business: str,
    account_id: str | None = None,
) -> dict:
    email = email.strip().lower()
    name = name.strip()
    business = business.strip()
    if not email or not name or not business:
        raise HTTPException(status_code=400, detail="Email, name, and business are required")

    token = secrets.token_urlsafe(32)
    user_id = f"user_{secrets.token_hex(6)}"
    expires = _utcnow() + timedelta(days=30)
    acct = account_id or settings.default_account_id

    db.add(
        UserSession(
            token=token,
            user_id=user_id,
            email=email,
            name=name,
            business=business,
            account_id=acct,
            expires_at=expires,
        )
    )
    db.commit()

    return {
        "token": token,
        "expires_at": expires.isoformat(),
        "user": {
            "id": user_id,
            "email": email,
            "name": name,
            "business": business,
            "account_id": acct,
            "authenticated": True,
        },
    }


def resolve_session(db: Session, token: Optional[str]) -> Optional[dict]:
    if not token:
        return None
    row = db.query(UserSession).filter(UserSession.token == token).first()
    if not row:
        return None
    expires = row.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < _utcnow():
        db.delete(row)
        db.commit()
        return None
    return {
        "id": row.user_id,
        "email": row.email,
        "name": row.name,
        "business": row.business,
        "account_id": row.account_id,
    }


def logout_session(db: Session, token: str) -> None:
    row = db.query(UserSession).filter(UserSession.token == token).first()
    if row:
        db.delete(row)
        db.commit()
