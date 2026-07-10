import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, Forecast, AlertsResponse, Transaction } from "../api/client";
import { StatCard } from "../components/StatCard";
import { RiskBadge } from "../components/RiskBadge";
import { Loading } from "../components/Loading";
import { EmptyState } from "../components/EmptyState";
import { ForecastChart, type ForecastOverlay } from "../charts/ForecastChart";
import { downloadCsv } from "../lib/exportCsv";
import {
  applyWhatIfScenarios,
  computeScenarioMetrics,
  RECURRING_CATEGORIES,
  WHAT_IF_PRESETS,
  type WhatIfScenario,
  type ScenarioMetrics,
} from "../lib/forecastWhatIf";
import {
  deleteScenarioSet,
  getAlertThreshold,
  getSavedScenarioSets,
  saveScenarioSet,
  type SavedScenarioSet,
} from "../lib/userSettings";
import { useToast } from "../components/Toast";
import { markForecastVisited } from "../lib/onboardingProgress";

const OVERLAY_COLORS = ["#f87171", "#34d399", "#a78bfa", "#fb923c", "#38bdf8"];

export function ForecastPage() {
  const { showToast } = useToast();
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [alerts, setAlerts] = useState<AlertsResponse | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"full" | "recurring">("full");
  const [scenarios, setScenarios] = useState<WhatIfScenario[]>([]);
  const [savedSets, setSavedSets] = useState<SavedScenarioSet[]>(getSavedScenarioSets());
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [saveName, setSaveName] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [customAmount, setCustomAmount] = useState("");

  useEffect(() => {
    markForecastVisited();
    const threshold = getAlertThreshold();
    Promise.all([api.getForecast(), api.getAlerts(undefined, threshold), api.getTransactions()])
      .then(([f, a, txs]) => {
        setForecast(f);
        setAlerts(a);
        setTransactions(txs);
      })
      .finally(() => setLoading(false));
  }, []);

  const recurringBurn30 = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    return transactions
      .filter(
        (t) =>
          !t.is_income &&
          RECURRING_CATEGORIES.has(t.category) &&
          new Date(t.date) >= cutoff
      )
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  }, [transactions]);

  const fullBurn30 = forecast?.expenses_30d ?? 0;

  const baseForecast = useMemo(() => {
    if (!forecast) return [];
    let points = forecast.forecast;
    if (viewMode === "recurring" && fullBurn30 > 0) {
      const ratio = recurringBurn30 / fullBurn30;
      const dailyAdj = (forecast.expenses_30d - recurringBurn30) / 30;
      let cumulative = 0;
      points = forecast.forecast.map((p, i) => {
        if (i === 0) return p;
        cumulative += dailyAdj * ratio;
        const balance = Math.round((p.balance + cumulative) * 100) / 100;
        return { ...p, balance, net_flow: p.net_flow + dailyAdj * 0.3 };
      });
    }
    return points;
  }, [forecast, viewMode, recurringBurn30, fullBurn30]);

  const displayForecast = useMemo(
    () => applyWhatIfScenarios(baseForecast, scenarios),
    [baseForecast, scenarios]
  );

  const chartOverlays = useMemo((): ForecastOverlay[] => {
    return compareIds
      .map((id, idx) => {
        const set = savedSets.find((s) => s.id === id);
        if (!set) return null;
        return {
          label: set.name,
          data: applyWhatIfScenarios(baseForecast, set.scenarios),
          color: OVERLAY_COLORS[idx % OVERLAY_COLORS.length],
          dashed: true,
        };
      })
      .filter(Boolean) as ForecastOverlay[];
  }, [compareIds, savedSets, baseForecast]);

  const scenarioComparison = useMemo((): ScenarioMetrics[] => {
    if (!forecast || baseForecast.length === 0) return [];
    const baseRunway = forecast.projected_runway_days;
    const rows: ScenarioMetrics[] = [
      computeScenarioMetrics("Base forecast", baseForecast, baseForecast, baseRunway),
    ];
    if (scenarios.length > 0) {
      const adjusted = applyWhatIfScenarios(baseForecast, scenarios);
      rows.push(
        computeScenarioMetrics("Current what-if", baseForecast, adjusted, baseRunway)
      );
    }
    for (const set of savedSets) {
      if (compareIds.includes(set.id)) {
        const adjusted = applyWhatIfScenarios(baseForecast, set.scenarios);
        rows.push(computeScenarioMetrics(set.name, baseForecast, adjusted, baseRunway));
      }
    }
    return rows;
  }, [forecast, baseForecast, scenarios, savedSets, compareIds]);

  const addPreset = (preset: (typeof WHAT_IF_PRESETS)[0]) => {
    setScenarios((prev) => [...prev, { ...preset, id: `${Date.now()}-${prev.length}` }]);
  };

  const addCustom = () => {
    const amount = Number(customAmount);
    if (!customLabel.trim() || !Number.isFinite(amount) || amount === 0) return;
    setScenarios((prev) => [
      ...prev,
      { id: `${Date.now()}`, label: customLabel.trim(), monthlyImpact: amount },
    ]);
    setCustomLabel("");
    setCustomAmount("");
  };

  const handleSaveSet = () => {
    if (!saveName.trim() || scenarios.length === 0) return;
    const saved = saveScenarioSet(saveName.trim(), scenarios);
    setSavedSets(getSavedScenarioSets());
    setSaveName("");
    showToast(`Saved scenario "${saved.name}"`, "success");
  };

  const handleLoadSet = (set: SavedScenarioSet) => {
    setScenarios(set.scenarios.map((s) => ({ ...s })));
    showToast(`Loaded "${set.name}"`, "info");
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 5)
    );
  };

  const handleDeleteSet = (id: string) => {
    deleteScenarioSet(id);
    setSavedSets(getSavedScenarioSets());
    setCompareIds((prev) => prev.filter((x) => x !== id));
  };

  if (loading) return <Loading message="Generating forecast…" />;
  if (!forecast || !alerts)
    return (
      <EmptyState
        title="No forecast data"
        description="Load mock transactions to generate a 90-day projection."
        action={
          <button
            className="btn btn-primary"
            onClick={() => api.mockLoad().then(() => window.location.reload())}
          >
            Load mock data
          </button>
        }
      />
    );

  const minPoint = displayForecast.reduce(
    (min, p) => (p.balance < min.balance ? p : min),
    displayForecast[0]
  );

  const exportForecast = () => {
    downloadCsv(
      "flowcast-forecast.csv",
      ["date", "balance", "lower", "upper", "net_flow"],
      displayForecast.map((p) => [p.date, p.balance, p.lower, p.upper, p.net_flow])
    );
  };

  return (
    <>
      <header className="page-header page-header--with-actions">
        <div>
          <h1>Cash Flow Forecast</h1>
          <p>90-day projected balance with what-if scenarios and recurring cost views.</p>
          {forecast.confidence && (
            <p className="forecast-confidence">
              <span className={`confidence-badge confidence-badge--${forecast.confidence}`}>
                {forecast.confidence} confidence
              </span>
              {forecast.model_label && (
                <span style={{ color: "var(--text-muted)", marginLeft: "0.5rem" }}>
                  {forecast.model_label}
                </span>
              )}
            </p>
          )}
        </div>
        <button type="button" className="btn" onClick={exportForecast}>
          Export CSV
        </button>
      </header>

      <div className="forecast-toggle-bar">
        <span className="forecast-toggle-label">View:</span>
        <button
          type="button"
          className={`btn btn-sm${viewMode === "full" ? " btn-primary" : ""}`}
          onClick={() => setViewMode("full")}
        >
          Full picture
        </button>
        <button
          type="button"
          className={`btn btn-sm${viewMode === "recurring" ? " btn-primary" : ""}`}
          onClick={() => setViewMode("recurring")}
        >
          Recurring only
        </button>
        {viewMode === "recurring" && (
          <span className="forecast-toggle-hint">
            Committed costs ~${recurringBurn30.toLocaleString()}/30d vs ${fullBurn30.toLocaleString()} total
          </span>
        )}
      </div>

      <div className="card-grid cols-4" style={{ marginBottom: "1.5rem" }}>
        <StatCard label="Today" value={`$${forecast.current_balance.toLocaleString()}`} />
        <StatCard
          label="Projected minimum"
          value={`$${minPoint.balance.toLocaleString()}`}
          sub={new Date(minPoint.date + "T12:00:00").toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
          })}
          variant={minPoint.balance < alerts.threshold ? "warning" : "safe"}
        />
        <StatCard label="Runway" value={`${forecast.projected_runway_days} days`} />
        <StatCard
          label="Risk level"
          value={<RiskBadge level={alerts.overall_risk} />}
          variant={
            alerts.overall_risk === "critical"
              ? "critical"
              : alerts.overall_risk === "warning"
                ? "warning"
                : "safe"
          }
        />
      </div>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <ForecastChart
          data={displayForecast}
          threshold={alerts.threshold}
          overlays={chartOverlays}
        />
        {compareIds.length > 0 && (
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 0 }}>
            Dashed lines = saved scenarios overlaid on base forecast
          </p>
        )}
      </div>

      <div className="card" style={{ marginBottom: "1.5rem" }}>
        <h3 style={{ marginTop: 0 }}>What-if scenarios</h3>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Add a hypothetical change — the forecast chart updates instantly. Save sets to compare later.
        </p>
        <div className="what-if-presets">
          {WHAT_IF_PRESETS.map((p) => (
            <button key={p.label} type="button" className="btn btn-sm" onClick={() => addPreset(p)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="what-if-custom">
          <input
            type="text"
            placeholder="Custom scenario label"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
          />
          <input
            type="number"
            placeholder="Monthly impact (+/−)"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
          />
          <button type="button" className="btn btn-primary btn-sm" onClick={addCustom}>
            Add
          </button>
        </div>
        {scenarios.length > 0 && (
          <>
            <ul className="what-if-list">
              {scenarios.map((s) => (
                <li key={s.id}>
                  <span>
                    {s.label}{" "}
                    <em>({s.monthlyImpact >= 0 ? "+" : ""}${s.monthlyImpact.toLocaleString()}/mo)</em>
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setScenarios((prev) => prev.filter((x) => x.id !== s.id))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
            <div className="what-if-save-row">
              <input
                type="text"
                placeholder="Name this scenario set…"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveSet}>
                Save scenario set
              </button>
            </div>
          </>
        )}
      </div>

      {scenarioComparison.length > 1 && (
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <h3 style={{ marginTop: 0 }}>Scenario comparison</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Compare runway and projected minimum balance across scenarios.
          </p>
          <div className="table-wrap">
            <table className="data-table scenario-comparison-table">
              <thead>
                <tr>
                  <th>Scenario</th>
                  <th>Runway</th>
                  <th>Δ vs base</th>
                  <th>Projected min</th>
                  <th>Min date</th>
                </tr>
              </thead>
              <tbody>
                {scenarioComparison.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.runwayDays >= 999 ? "999+" : `${row.runwayDays} days`}</td>
                    <td className={row.runwayDelta < 0 ? "risk-critical" : row.runwayDelta > 0 ? "risk-safe" : ""}>
                      {row.label === "Base forecast"
                        ? "—"
                        : `${row.runwayDelta >= 0 ? "+" : ""}${row.runwayDelta} days`}
                    </td>
                    <td>${row.minBalance.toLocaleString()}</td>
                    <td>
                      {new Date(row.minBalanceDate + "T12:00:00").toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {savedSets.length > 0 && (
        <div className="card" style={{ marginBottom: "1.5rem" }}>
          <h3 style={{ marginTop: 0 }}>Saved scenarios</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Load a saved set or toggle compare to overlay it on the chart.
          </p>
          <ul className="saved-scenarios-list">
            {savedSets.map((set) => (
              <li key={set.id}>
                <div>
                  <strong>{set.name}</strong>
                  <span className="saved-scenarios-meta">
                    {set.scenarios.length} item(s) ·{" "}
                    {new Date(set.createdAt).toLocaleDateString("en-US")}
                  </span>
                </div>
                <div className="saved-scenarios-actions">
                  <button type="button" className="btn btn-sm" onClick={() => handleLoadSet(set)}>
                    Load
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm${compareIds.includes(set.id) ? " btn-primary" : ""}`}
                    onClick={() => toggleCompare(set.id)}
                  >
                    {compareIds.includes(set.id) ? "On chart ✓" : "Compare"}
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => handleDeleteSet(set.id)}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Threshold alerts</h3>
        <p style={{ color: "var(--text-muted)" }}>
          Alert when balance drops below ${alerts.threshold.toLocaleString()}.{" "}
          <Link to="/settings" style={{ color: "var(--accent)" }}>
            Change threshold →
          </Link>
        </p>
        {alerts.alerts.length === 0 ? (
          <p className="risk-safe">No threshold breaches predicted in the next 90 days.</p>
        ) : (
          <ul style={{ padding: 0, listStyle: "none" }}>
            {alerts.alerts.map((a, i) => (
              <li
                key={i}
                className={`insight-card ${a.risk_level === "critical" ? "critical" : ""}`}
                style={{ marginBottom: "1rem" }}
              >
                <RiskBadge level={a.risk_level} />
                <p style={{ margin: "0.5rem 0 0" }}>{a.message}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
