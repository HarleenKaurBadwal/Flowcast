import { useEffect, useState } from "react";
import { api, type EntityBalance } from "../api/client";
import { getActiveAccountId, setActiveAccountId } from "../lib/activeAccount";

export function EntityBalances() {
  const [entities, setEntities] = useState<EntityBalance[]>([]);
  const [activeId, setActiveId] = useState(getActiveAccountId());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getEntities()
      .then((res) => setEntities(res.entities))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onChange = () => setActiveId(getActiveAccountId());
    window.addEventListener("flowcast-account-changed", onChange);
    return () => window.removeEventListener("flowcast-account-changed", onChange);
  }, []);

  if (loading || entities.length <= 1) return null;

  const handleSelect = (accountId: string) => {
    if (accountId === activeId) return;
    setActiveAccountId(accountId);
    setActiveId(accountId);
    window.location.reload();
  };

  return (
    <section className="card entity-balances">
      <div className="entity-balances-header">
        <h3>Entities</h3>
        <p>Switch between demo client accounts.</p>
      </div>
      <div className="entity-balances-grid">
        {entities.map((e) => (
          <button
            key={e.account_id}
            type="button"
            className={`entity-balance-card ${e.account_id === activeId ? "active" : ""}`}
            onClick={() => handleSelect(e.account_id)}
          >
            <span className="entity-balance-label">{e.label}</span>
            <strong>${e.current_balance.toLocaleString(undefined, { maximumFractionDigits: 0 })}</strong>
            {e.is_primary && <span className="entity-badge">Primary</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
