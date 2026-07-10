from __future__ import annotations

from sqlalchemy.orm import Session

from config import settings
from database.models import AccountBalance, PlaidConnection
from mock_data.generator import DEMO_CLIENT_ACCOUNTS, DEMO_ENTITY_BALANCES


def list_entities(db: Session) -> list[dict]:
    """Multi-entity balances for demo clients + any linked accounts."""
    balances = {
        row.account_id: float(row.current_balance)
        for row in db.query(AccountBalance).all()
    }
    connections = {
        row.account_id: row
        for row in db.query(PlaidConnection).all()
    }

    entities: list[dict] = []
    seen: set[str] = set()

    for account_id, label in DEMO_CLIENT_ACCOUNTS.items():
        conn = connections.get(account_id)
        entities.append(
            {
                "account_id": account_id,
                "label": label,
                "current_balance": balances.get(
                    account_id, DEMO_ENTITY_BALANCES.get(account_id, 0.0)
                ),
                "linked": conn is not None,
                "is_demo": bool(conn.is_demo) if conn else account_id != settings.default_account_id,
                "is_primary": account_id == settings.default_account_id,
            }
        )
        seen.add(account_id)

    for account_id, conn in connections.items():
        if account_id in seen:
            continue
        entities.append(
            {
                "account_id": account_id,
                "label": conn.institution_name or account_id,
                "current_balance": balances.get(account_id, 0.0),
                "linked": True,
                "is_demo": bool(conn.is_demo),
                "is_primary": account_id == settings.default_account_id,
            }
        )

    return entities
