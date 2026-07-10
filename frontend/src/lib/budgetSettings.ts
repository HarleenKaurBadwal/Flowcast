const BUDGET_KEY = "flowcast_category_budgets";

export const BUDGET_CATEGORIES = ["Rent", "Payroll", "Suppliers", "Subscriptions", "Other"] as const;

export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export const DEFAULT_BUDGETS: Record<BudgetCategory, number> = {
  Rent: 3500,
  Payroll: 5000,
  Suppliers: 1500,
  Subscriptions: 400,
  Other: 600,
};

export function getCategoryBudgets(): Record<BudgetCategory, number> {
  const raw = localStorage.getItem(BUDGET_KEY);
  if (!raw) return { ...DEFAULT_BUDGETS };
  try {
    const parsed = JSON.parse(raw) as Record<string, number>;
    return { ...DEFAULT_BUDGETS, ...parsed };
  } catch {
    return { ...DEFAULT_BUDGETS };
  }
}

export function setCategoryBudget(category: BudgetCategory, amount: number): void {
  const budgets = getCategoryBudgets();
  budgets[category] = amount;
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}

export function setCategoryBudgets(budgets: Record<BudgetCategory, number>): void {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
}
