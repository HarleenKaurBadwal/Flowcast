import { parseApiError } from "./parseError";
import { getAuthHeaders } from "../lib/auth";
import { getActiveAccountId, DEFAULT_ACCOUNT_ID } from "../lib/activeAccount";

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

export const ACCOUNT_ID = DEFAULT_ACCOUNT_ID;

export interface ConnectBankPayload {
  account_type: string;
  bank_name: string;
}

const REQUEST_TIMEOUT_MS = 10_000;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "X-Mock-User": "user_demo",
        ...getAuthHeaders(),
        ...options?.headers,
      },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(parseApiError(text, res.status));
    }
    return res.json();
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        "Could not reach the Flowcast API. Start the backend: cd backend && uvicorn main:app --reload --port 8000"
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface User {
  id: string;
  email: string;
  name: string;
  business: string;
  account_id: string;
  authenticated?: boolean;
}

export interface Transaction {
  id: string;
  account_id: string;
  amount: number;
  date: string;
  category: string;
  merchant_name: string;
  is_income: boolean;
  created_at?: string;
}

export interface ForecastPoint {
  date: string;
  balance: number;
  lower: number;
  upper: number;
  net_flow: number;
}

export interface Forecast {
  account_id: string;
  current_balance: number;
  income_30d: number;
  expenses_30d: number;
  projected_runway_days: number;
  forecast: ForecastPoint[];
  model: string;
  model_label?: string;
  confidence?: string;
  confidence_score?: number;
}

export interface AlertItem {
  type: string;
  risk_level: string;
  message: string;
  predicted_date?: string;
  predicted_balance?: number;
  threshold: number;
}

export interface AlertsResponse {
  account_id: string;
  overall_risk: string;
  threshold: number;
  alerts: AlertItem[];
}

export interface ApiCostSummary {
  account_id: string;
  period_days: number;
  total_cost_usd: number;
  total_calls: number;
  failed_calls: number;
  by_endpoint: { endpoint: string; calls: number; cost_usd: number; failures: number }[];
  most_expensive: { endpoint: string; calls: number; cost_usd: number; failures: number }[];
}

export interface ApiInsight {
  pattern: string;
  severity: string;
  endpoint: string;
  message: string;
  suggestion: string;
  estimated_savings_usd: number;
}

export interface ApiInsightsResponse {
  account_id: string;
  patterns: ApiInsight[];
  total_estimated_savings_usd: number;
  summary: ApiCostSummary;
}

export interface SpendingBreakdown {
  account_id: string;
  period_days: number;
  total_expenses: number;
  categories: { name: string; amount: number }[];
}

export interface CashFlowCalendarResponse {
  account_id: string;
  year: number;
  month: number;
  heavy_spend_threshold: number;
  days: {
    date: string;
    day: number;
    weekday: number;
    income: number;
    expenses: number;
    net: number;
    transaction_count: number;
    mood: string;
  }[];
}

export interface UpcomingCashEvent {
  date: string;
  merchant_name: string;
  category: string;
  amount: number;
  is_income: boolean;
  event_type: string;
  days_until: number;
}

export interface UpcomingCashEvents {
  account_id: string;
  horizon_days: number;
  events: UpcomingCashEvent[];
  total_projected_income: number;
  total_projected_expenses: number;
  net_projected: number;
}

export interface WeeklyDigest {
  account_id: string;
  subject: string;
  preview_text: string;
  current_balance: number;
  runway_days: number;
  biggest_expense?: { merchant: string; amount: number; category: string } | null;
  forecast_30d_min?: number | null;
  risk_message?: string | null;
  delivery_note: string;
  sendgrid_configured?: boolean;
}

export interface AccountCostRow {
  account_id: string;
  label: string;
  calls: number;
  cost_usd: number;
  failures: number;
}

export interface CostByAccount {
  period_days: number;
  accounts: AccountCostRow[];
  total_cost_usd: number;
}

export interface PlaidStatus {
  plaid_configured: boolean;
  plaid_env: string | null;
  linked: boolean;
  institution_name: string | null;
  account_type: string | null;
  bank_name: string | null;
  is_demo: boolean;
  item_id: string | null;
  transaction_count: number;
  country_codes?: string[];
  last_synced_at?: string | null;
  last_sync_status?: string | null;
  last_sync_error?: string | null;
}

export interface PlaidInstitution {
  id: string;
  name: string;
}

export interface PlaidInstitutionsResult {
  institutions: PlaidInstitution[];
  total: number;
  source: string;
}

export interface PlaidLinkToken {
  link_token: string;
  expiration?: string;
  plaid_env: string;
}

export interface PlaidConnectResult {
  message: string;
  account_id: string;
  item_id: string;
  institution_name: string | null;
  account_type: string | null;
  bank_name: string | null;
  is_demo: boolean;
}

export interface PlaidSyncResult {
  account_id: string;
  added: number;
  modified: number;
  removed: number;
  sync_pages: number;
  current_balance: number;
  institution_name?: string | null;
}

export interface AlertHistoryItem {
  id: number;
  alert_type: string;
  risk_level: string;
  message: string;
  predicted_date?: string | null;
  threshold?: number | null;
  created_at: string;
}

export interface EntityBalance {
  account_id: string;
  label: string;
  current_balance: number;
  linked: boolean;
  is_demo: boolean;
  is_primary: boolean;
}

export interface ShareLink {
  token: string;
  account_id: string;
  label: string;
  expires_at: string;
  share_path: string;
}

export interface SharedReport {
  label: string;
  account_id: string;
  expires_at: string;
  forecast: {
    current_balance: number;
    projected_runway_days: number;
    income_30d: number;
    expenses_30d: number;
    model?: string;
    model_label?: string;
    confidence?: string;
    forecast: ForecastPoint[];
  };
  alerts: AlertsResponse;
}

export interface AuthPayload {
  email: string;
  name: string;
  business: string;
  account_id?: string;
}

export interface AuthResult {
  token: string;
  expires_at: string;
  user: User;
}

export const api = {
  getMe: () => request<User>("/auth/me"),
  login: (payload: AuthPayload) =>
    request<AuthResult>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  getEntities: () => request<{ entities: EntityBalance[] }>("/entities"),
  getAlertHistory: (accountId = getActiveAccountId(), limit = 50) =>
    request<{ account_id: string; history: AlertHistoryItem[] }>(
      `/alerts/${accountId}/history?limit=${limit}`
    ),
  createShareLink: (label = "Accountant view", accountId = getActiveAccountId(), expiresDays = 7) =>
    request<ShareLink>("/share/links", {
      method: "POST",
      body: JSON.stringify({ account_id: accountId, label, expires_days: expiresDays }),
    }),
  getSharedReport: (token: string) => request<SharedReport>(`/share/${token}`),
  testSms: (to: string, message?: string) =>
    request<{ sent: boolean; message: string; preview?: string }>("/notifications/test-sms", {
      method: "POST",
      body: JSON.stringify({ to, message }),
    }),
  testSlack: (message?: string) =>
    request<{ sent: boolean; message: string; preview?: string }>("/notifications/test-slack", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
  getTransactions: (accountId = getActiveAccountId()) =>
    request<Transaction[]>(`/transactions?account_id=${accountId}`),
  mockLoad: (accountId = getActiveAccountId()) =>
    request<{ transactions_created: number; message?: string }>("/transactions/mock-load", {
      method: "POST",
      body: JSON.stringify({ account_id: accountId, seed_api: true }),
    }),
  quickStartDemo: () =>
    request<{ message: string; transactions_created: number; is_demo: boolean }>(
      "/demo/quick-start",
      { method: "POST" }
    ),
  getSpendingBreakdown: (accountId = getActiveAccountId(), days = 30) =>
    request<SpendingBreakdown>(
      `/transactions/analytics/spending?account_id=${accountId}&days=${days}`
    ),
  getCashFlowCalendar: (accountId = getActiveAccountId(), year?: number, month?: number) => {
    const params = new URLSearchParams({ account_id: accountId });
    if (year != null) params.set("year", String(year));
    if (month != null) params.set("month", String(month));
    return request<CashFlowCalendarResponse>(`/transactions/analytics/calendar?${params}`);
  },
  getUpcomingCashEvents: (accountId = getActiveAccountId(), days = 90) =>
    request<UpcomingCashEvents>(
      `/transactions/analytics/upcoming-events?account_id=${accountId}&days=${days}`
    ),
  getForecast: (accountId = getActiveAccountId()) =>
    request<Forecast>(`/forecast/${accountId}`),
  getAlerts: (accountId = getActiveAccountId(), threshold?: number) => {
    const params = new URLSearchParams();
    if (threshold != null) params.set("threshold", String(threshold));
    const qs = params.toString();
    return request<AlertsResponse>(
      `/alerts/${accountId}${qs ? `?${qs}` : ""}`
    );
  },
  getDigestPreview: (accountId = getActiveAccountId(), threshold?: number) => {
    const params = new URLSearchParams();
    if (threshold != null) params.set("threshold", String(threshold));
    const qs = params.toString();
    return request<WeeklyDigest>(
      `/alerts/${accountId}/digest-preview${qs ? `?${qs}` : ""}`
    );
  },
  sendDigest: (email: string, accountId = getActiveAccountId(), threshold?: number) =>
    request<{ sent: boolean; message: string }>(`/alerts/${accountId}/digest-send`, {
      method: "POST",
      body: JSON.stringify({ email, threshold }),
    }),
  getApiCostSummary: (accountId = getActiveAccountId(), days = 30) =>
    request<ApiCostSummary>(`/api-costs/summary?account_id=${accountId}&days=${days}`),
  getApiCostTimeline: (accountId = getActiveAccountId(), days = 14) =>
    request<{ timeline: { date: string; calls: number; cost_usd: number; failures: number }[] }>(
      `/api-costs/timeline?account_id=${accountId}&days=${days}`
    ),
  getApiInsights: (accountId = getActiveAccountId()) =>
    request<ApiInsightsResponse>(`/api-costs/insights?account_id=${accountId}`),
  getApiCostByAccount: (days = 30) =>
    request<CostByAccount>(`/api-costs/by-account?days=${days}`),
  mockApiCall: (endpoint: string, status = 200) =>
    request<{ cost_usd: number }>("/api-costs/mock-call", {
      method: "POST",
      body: JSON.stringify({ endpoint, account_id: getActiveAccountId(), status }),
    }),
  getPlaidStatus: (accountId = getActiveAccountId()) =>
    request<PlaidStatus>(`/plaid/status?account_id=${accountId}`),
  getPlaidInstitutions: (query = "", offset = 0, count = 100) =>
    request<PlaidInstitutionsResult>(
      `/plaid/institutions?query=${encodeURIComponent(query)}&offset=${offset}&count=${count}`
    ),
  createPlaidLinkToken: (accountId = getActiveAccountId()) =>
    request<PlaidLinkToken>("/plaid/link-token", {
      method: "POST",
      body: JSON.stringify({ account_id: accountId }),
    }),
  connectDemoBank: (
    payload: ConnectBankPayload & { business_name: string },
    accountId = getActiveAccountId()
  ) =>
    request<PlaidConnectResult>("/plaid/demo-connect", {
      method: "POST",
      body: JSON.stringify({ account_id: accountId, ...payload }),
    }),
  exchangePlaidPublicToken: (
    publicToken: string,
    payload: ConnectBankPayload,
    accountId = getActiveAccountId()
  ) =>
    request<PlaidConnectResult>("/plaid/exchange-public-token", {
      method: "POST",
      body: JSON.stringify({
        public_token: publicToken,
        account_id: accountId,
        account_type: payload.account_type,
        bank_name: payload.bank_name,
      }),
    }),
  syncPlaidTransactions: (accountId = getActiveAccountId(), replaceExisting = false) =>
    request<PlaidSyncResult>("/plaid/sync-transactions", {
      method: "POST",
      body: JSON.stringify({
        account_id: accountId,
        replace_existing: replaceExisting,
      }),
    }),
};
