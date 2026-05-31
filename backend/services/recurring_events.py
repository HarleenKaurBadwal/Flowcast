"""Project upcoming recurring cash events from transaction history."""

from __future__ import annotations

from calendar import monthrange
from collections import defaultdict
from datetime import date, timedelta
from typing import Optional

from sqlalchemy.orm import Session

from database.models import Transaction


def _dom_for_month(year: int, month: int, target_dom: int) -> Optional[date]:
    _, last = monthrange(year, month)
    day = min(target_dom, last)
    return date(year, month, day)


def _detect_recurring_patterns(db: Session, account_id: str, lookback_days: int = 120) -> list[dict]:
    cutoff = date.today() - timedelta(days=lookback_days)
    txs = (
        db.query(Transaction)
        .filter(Transaction.account_id == account_id, Transaction.date >= cutoff)
        .order_by(Transaction.date)
        .all()
    )

    groups: dict[tuple, list] = defaultdict(list)
    for t in txs:
        key = (t.merchant_name, t.category, t.is_income)
        groups[key].append(t)

    patterns: list[dict] = []
    for (merchant, category, is_income), items in groups.items():
        if len(items) < 2:
            continue
        doms = [t.date.day for t in items]
        dom = max(set(doms), key=doms.count)
        amounts = sorted(float(t.amount) for t in items)
        median = amounts[len(amounts) // 2]
        patterns.append(
            {
                "merchant_name": merchant,
                "category": category,
                "is_income": is_income,
                "amount": round(median, 2),
                "day_of_month": dom,
                "occurrences": len(items),
            }
        )

    patterns.sort(key=lambda p: (p["day_of_month"], p["merchant_name"]))
    return patterns


def get_upcoming_cash_events(
    db: Session,
    account_id: str,
    horizon_days: int = 90,
) -> dict:
    patterns = _detect_recurring_patterns(db, account_id)
    today = date.today()
    end = today + timedelta(days=horizon_days)
    events: list[dict] = []

    cursor = today.replace(day=1)
    while cursor <= end:
        y, m = cursor.year, cursor.month
        for p in patterns:
            event_date = _dom_for_month(y, m, p["day_of_month"])
            if event_date and today <= event_date <= end:
                events.append(
                    {
                        "date": event_date.isoformat(),
                        "merchant_name": p["merchant_name"],
                        "category": p["category"],
                        "amount": p["amount"],
                        "is_income": p["is_income"],
                        "event_type": "recurring",
                        "days_until": (event_date - today).days,
                    }
                )
        if m == 12:
            cursor = date(y + 1, 1, 1)
        else:
            cursor = date(y, m + 1, 1)

    events.sort(key=lambda e: e["date"])
    total_in = round(sum(e["amount"] for e in events if e["is_income"]), 2)
    total_out = round(abs(sum(e["amount"] for e in events if not e["is_income"])), 2)

    return {
        "account_id": account_id,
        "horizon_days": horizon_days,
        "events": events,
        "total_projected_income": total_in,
        "total_projected_expenses": total_out,
        "net_projected": round(total_in - total_out, 2),
    }
