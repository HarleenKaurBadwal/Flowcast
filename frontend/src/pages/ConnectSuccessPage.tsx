import { Link, useLocation, useNavigate } from "react-router-dom";
import type { LinkableAccount } from "../data/linkableAccounts";
import { setBankConnected } from "../lib/onboardingStorage";

export type ConnectSuccessState = {
  institutionName: string;
  bankName: string;
  accountType: string;
  isDemo: boolean;
  linkedAccounts: LinkableAccount[];
};

export function ConnectSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as Partial<ConnectSuccessState>;

  const {
    institutionName = "Your bank",
    bankName = "Bank",
    accountType = "Business account",
    isDemo = true,
    linkedAccounts = [],
  } = state;

  if (!state.institutionName) {
    return (
      <div className="onboarding-page">
        <main className="link-bank-main">
          <div className="card link-bank-connected">
            <h1>Session expired</h1>
            <p style={{ color: "var(--text-muted)" }}>Start the bank connection again.</p>
            <Link to="/onboarding/connect" className="btn btn-primary">
              Connect bank
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const handleContinue = () => {
    setBankConnected({
      accountType,
      bankName,
      institutionName,
      isDemo,
      linkedAccounts: linkedAccounts.map((a) => ({
        id: a.id,
        label: a.label,
        mask: a.mask,
      })),
    });
    navigate("/onboarding", {
      replace: true,
      state: {
        bankConnected: true,
        institutionName,
        message: isDemo
          ? `Connected ${linkedAccounts.length} demo account(s). Tap Sync Now to load sample transactions.`
          : `Connected ${linkedAccounts.length} account(s) via Plaid. Tap Sync Now to import transactions.`,
      },
    });
  };

  return (
    <div className="onboarding-page link-bank-page">
      <header className="onboarding-topbar onboarding-topbar--logo-only">
        <Link to="/onboarding" className="onboarding-brand">
          Flowcast
        </Link>
      </header>

      <main className="link-bank-main">
        <div className="connect-success-card card">
          <div className="connect-success-icon" aria-hidden>
            ✓
          </div>
          <h1>Bank connected</h1>
          <p className="connect-success-sub">
            <strong>{institutionName}</strong>
            {isDemo && (
              <span className="settings-badge" style={{ marginLeft: "0.5rem" }}>
                Demo
              </span>
            )}
          </p>

          <div className="connect-success-details">
            <p>
              <span className="connect-success-label">Primary type</span>
              {accountType}
            </p>
            <p>
              <span className="connect-success-label">Institution</span>
              {bankName}
            </p>
            <p>
              <span className="connect-success-label">Access</span>
              Read-only · transactions &amp; balances
            </p>
          </div>

          <h2 className="connect-success-accounts-title">Linked accounts</h2>
          <ul className="connect-success-accounts">
            {linkedAccounts.map((acct) => (
              <li key={acct.id}>
                <div>
                  <strong>{acct.label}</strong>
                  <span className="connect-success-mask">{acct.mask}</span>
                </div>
                <span
                  className={
                    acct.balance >= 0 ? "connect-success-balance" : "connect-success-balance negative"
                  }
                >
                  ${Math.abs(acct.balance).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>

          <div className="connect-success-next card">
            <h3>Next step</h3>
            <p>
              Sync your transaction history so Flowcast can build your 90-day cash flow
              forecast and runway estimate.
            </p>
          </div>

          <button type="button" className="btn btn-primary connect-success-cta" onClick={handleContinue}>
            Continue to sync transactions
          </button>
          <p className="link-bank-secure-note">
            Flowcast never stores your bank password · encrypted connection
          </p>
        </div>
      </main>
    </div>
  );
}
