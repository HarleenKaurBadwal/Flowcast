const ACCOUNT_KEY = "flowcast_active_account";
export const DEFAULT_ACCOUNT_ID = "acct_main";

export function getActiveAccountId(): string {
  return localStorage.getItem(ACCOUNT_KEY) || DEFAULT_ACCOUNT_ID;
}

export function setActiveAccountId(accountId: string): void {
  localStorage.setItem(ACCOUNT_KEY, accountId);
  window.dispatchEvent(new CustomEvent("flowcast-account-changed", { detail: accountId }));
}
