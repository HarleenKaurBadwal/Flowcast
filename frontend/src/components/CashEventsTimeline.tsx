import type { UpcomingCashEvent } from "../api/client";

interface Props {
  events: UpcomingCashEvent[];
  horizonDays: number;
  netProjected: number;
}

function formatDate(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function CashEventsTimeline({ events, horizonDays, netProjected }: Props) {
  const upcoming = events.filter((e) => e.days_until >= 0).slice(0, 14);

  if (upcoming.length === 0) {
    return (
      <p style={{ color: "var(--text-muted)", margin: 0 }}>
        No recurring events detected yet — sync more transaction history.
      </p>
    );
  }

  return (
    <div className="cash-events-timeline">
      <p className="cash-events-summary">
        Next {horizonDays} days:{" "}
        <strong className={netProjected >= 0 ? "risk-safe" : "risk-critical"}>
          {netProjected >= 0 ? "+" : "−"}${Math.abs(netProjected).toLocaleString()} net
        </strong>{" "}
        from recurring items
      </p>
      <ol className="cash-events-list">
        {upcoming.map((e, i) => (
          <li
            key={`${e.date}-${e.merchant_name}-${i}`}
            className={`cash-event-item cash-event-item--${e.is_income ? "in" : "out"}`}
          >
            <span className="cash-event-date">{formatDate(e.date)}</span>
            <span className="cash-event-detail">
              <strong>{e.merchant_name}</strong>
              <span className="cash-event-category">{e.category}</span>
            </span>
            <span className="cash-event-amount">
              {e.is_income ? "+" : "−"}${Math.abs(e.amount).toLocaleString()}
            </span>
            {e.days_until === 0 && <span className="cash-event-badge">Today</span>}
            {e.days_until > 0 && e.days_until <= 7 && (
              <span className="cash-event-badge">In {e.days_until}d</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
