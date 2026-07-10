import { useState } from "react";
import {
  BUDGET_CATEGORIES,
  getCategoryBudgets,
  setCategoryBudget,
  type BudgetCategory,
} from "../lib/budgetSettings";

interface CategorySpend {
  name: string;
  amount: number;
}

interface Props {
  categories: CategorySpend[];
}

export function BudgetVsActual({ categories }: Props) {
  const [budgets, setBudgets] = useState(getCategoryBudgets());
  const [editing, setEditing] = useState<BudgetCategory | null>(null);
  const [editValue, setEditValue] = useState("");

  const rows = BUDGET_CATEGORIES.map((name) => {
    const actual = categories.find((c) => c.name === name)?.amount ?? 0;
    const budget = budgets[name];
    const pct = budget > 0 ? Math.round((actual / budget) * 100) : 0;
    const over = actual > budget;
    return { name, actual, budget, pct, over };
  }).filter((r) => r.actual > 0 || r.budget > 0);

  const startEdit = (name: BudgetCategory, current: number) => {
    setEditing(name);
    setEditValue(String(current));
  };

  const saveEdit = (name: BudgetCategory) => {
    const value = Number(editValue);
    if (!Number.isFinite(value) || value <= 0) return;
    setCategoryBudget(name, value);
    setBudgets(getCategoryBudgets());
    setEditing(null);
  };

  if (rows.length === 0) {
    return <p style={{ color: "var(--text-muted)", margin: 0 }}>No spending data for budgets yet.</p>;
  }

  return (
    <div className="budget-vs-actual">
      {rows.map((row) => (
        <div key={row.name} className="budget-row">
          <div className="budget-row-header">
            <span className="budget-row-name">{row.name}</span>
            <span className={`budget-row-pct${row.over ? " budget-row-pct--over" : ""}`}>
              {row.pct}% of budget
            </span>
          </div>
          <div className="budget-bar-track">
            <div
              className={`budget-bar-fill${row.over ? " budget-bar-fill--over" : ""}`}
              style={{ width: `${Math.min(row.pct, 100)}%` }}
            />
            {row.pct > 100 && (
              <div
                className="budget-bar-over"
                style={{ width: `${Math.min(row.pct - 100, 50)}%` }}
              />
            )}
          </div>
          <div className="budget-row-footer">
            <span>
              Actual: <strong>${row.actual.toLocaleString()}</strong>
            </span>
            <span className="budget-budget-edit">
              Budget:{" "}
              {editing === row.name ? (
                <>
                  <input
                    type="number"
                    className="budget-inline-input"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveEdit(row.name as BudgetCategory)}
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => saveEdit(row.name as BudgetCategory)}
                  >
                    Save
                  </button>
                </>
              ) : (
                <>
                  <strong>${row.budget.toLocaleString()}</strong>
                  <button
                    type="button"
                    className="btn btn-sm budget-edit-btn"
                    onClick={() => startEdit(row.name as BudgetCategory, row.budget)}
                  >
                    Edit
                  </button>
                </>
              )}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
