import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, type SharedReport } from "../api/client";
import { Loading } from "../components/Loading";
import { RiskBadge } from "../components/RiskBadge";

export function SharedReportPage() {
  const { token } = useParams<{ token: string }>();
  const [report, setReport] = useState<SharedReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .getSharedReport(token)
      .then(setReport)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load report"));
  }, [token]);

  if (error) {
    return (
      <div className="share-page">
        <div className="card share-card">
          <h1>Link unavailable</h1>
          <p style={{ color: "var(--text-muted)" }}>{error}</p>
          <Link to="/" className="btn btn-primary">
            Go to Flowcast
          </Link>
        </div>
      </div>
    );
  }

  if (!report) return <Loading message="Loading shared report…" />;

  const forecast = report.forecast;

  return (
    <div className="share-page">
      <div className="share-card card">
        <header className="share-header">
          <p className="share-eyebrow">Read-only cash flow report</p>
          <h1>{report.label}</h1>
          <p style={{ color: "var(--text-muted)" }}>
            Expires {new Date(report.expires_at).toLocaleString()}
          </p>
        </header>

        <div className="share-stats">
          <div>
            <span>Current balance</span>
            <strong>${forecast.current_balance.toLocaleString()}</strong>
          </div>
          <div>
            <span>Runway</span>
            <strong>{forecast.projected_runway_days} days</strong>
          </div>
          <div>
            <span>30d income / expenses</span>
            <strong>
              ${forecast.income_30d.toLocaleString()} / ${forecast.expenses_30d.toLocaleString()}
            </strong>
          </div>
        </div>

        {forecast.confidence && (
          <p className="forecast-confidence">
            Forecast confidence: <strong>{forecast.confidence}</strong>
            {forecast.model_label ? ` · ${forecast.model_label}` : ""}
          </p>
        )}

        <section>
          <h3>Active alerts</h3>
          <p style={{ marginBottom: "0.75rem" }}>
            Overall risk: <RiskBadge level={report.alerts.overall_risk} />
          </p>
          <ul className="share-alert-list">
            {report.alerts.alerts.map((a, i) => (
              <li key={`${a.type}-${i}`}>
                <RiskBadge level={a.risk_level} />
                <span>{a.message}</span>
              </li>
            ))}
            {report.alerts.alerts.length === 0 && (
              <li style={{ color: "var(--text-muted)" }}>No active warnings.</li>
            )}
          </ul>
        </section>

        <footer className="share-footer">
          <Link to="/" className="btn">
            Open Flowcast
          </Link>
        </footer>
      </div>
    </div>
  );
}
