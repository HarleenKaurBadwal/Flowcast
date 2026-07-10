import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, PlaidStatus } from "../api/client";
import { useUserProfile } from "../components/UserProfileContext";
import { useToast } from "../components/Toast";
import { SyncStatusBadge } from "../components/SyncStatusBadge";
import { useTheme } from "../components/ThemeProvider";
import { clearBankConnection, getBankMeta } from "../lib/onboardingStorage";
import { tryDemo } from "../lib/tryDemo";
import { clearAuthToken } from "../lib/auth";
import {
  clearSavedScenarios,
  clearSetupComplete,
  getAlertThreshold,
  getDigestEmail,
  isDemoMode,
  isDigestEnabled,
  isSetupComplete,
  setAlertThreshold,
  setDigestEmail,
  setDigestEnabled,
} from "../lib/userSettings";

export function SettingsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { profile, updateProfile } = useUserProfile();
  const { theme, setTheme } = useTheme();
  const [plaidStatus, setPlaidStatus] = useState<PlaidStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [creatingShare, setCreatingShare] = useState(false);
  const [smsPhone, setSmsPhone] = useState("");
  const [testingSms, setTestingSms] = useState(false);
  const [testingSlack, setTestingSlack] = useState(false);

  const [thresholdInput, setThresholdInput] = useState(String(getAlertThreshold()));
  const [emailInput, setEmailInput] = useState(getDigestEmail());
  const [digestOn, setDigestOn] = useState(isDigestEnabled());
  const [sendingDigest, setSendingDigest] = useState(false);

  const [nameInput, setNameInput] = useState(profile.name);
  const [businessInput, setBusinessInput] = useState(profile.business);
  const [profileEmailInput, setProfileEmailInput] = useState(profile.email);

  const bankMeta = getBankMeta();

  useEffect(() => {
    api
      .getPlaidStatus()
      .then(setPlaidStatus)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setNameInput(profile.name);
    setBusinessInput(profile.business);
    setProfileEmailInput(profile.email);
  }, [profile]);

  const saveThreshold = () => {
    const value = Number(thresholdInput);
    if (!Number.isFinite(value) || value <= 0) return;
    setAlertThreshold(value);
    showToast(`Alert threshold set to $${value.toLocaleString()}`, "success");
  };

  const saveDigest = () => {
    setDigestEmail(emailInput.trim());
    setDigestEnabled(digestOn);
    showToast(digestOn ? "Weekly digest preferences saved" : "Weekly digest disabled", "info");
  };

  const sendDigestNow = async () => {
    const email = emailInput.trim();
    if (!email) {
      showToast("Enter an email address first", "info");
      return;
    }
    setSendingDigest(true);
    try {
      const result = await api.sendDigest(email, undefined, getAlertThreshold());
      showToast(result.message, result.sent ? "success" : "info");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to send digest", "info");
    } finally {
      setSendingDigest(false);
    }
  };

  const saveProfile = () => {
    const name = nameInput.trim();
    const business = businessInput.trim();
    if (!name || !business) {
      showToast("Name and business are required", "info");
      return;
    }
    updateProfile({
      name,
      business,
      email: profileEmailInput.trim(),
    });
    if (profileEmailInput.trim()) {
      setDigestEmail(profileEmailInput.trim());
      setEmailInput(profileEmailInput.trim());
    }
    showToast("Profile updated", "success");
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await tryDemo();
      showToast("Demo data refreshed", "success");
      navigate("/dashboard", { replace: true });
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Reset failed", "info");
    } finally {
      setResetting(false);
    }
  };

  const handleRestartOnboarding = () => {
    clearSetupComplete();
    clearBankConnection();
    clearSavedScenarios();
    navigate("/onboarding", { replace: true, state: { fresh: true } });
  };

  const refreshPlaidStatus = () =>
    api.getPlaidStatus().then(setPlaidStatus);

  const handleResync = async () => {
    setSyncing(true);
    try {
      const result = await api.syncPlaidTransactions(undefined, false);
      showToast(
        `Synced ${result.added} new transactions · balance $${result.current_balance.toLocaleString()}`,
        "success"
      );
      await refreshPlaidStatus();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Sync failed", "info");
      await refreshPlaidStatus();
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateShareLink = async () => {
    setCreatingShare(true);
    try {
      const link = await api.createShareLink("Accountant view");
      const url = `${window.location.origin}${link.share_path}`;
      setShareUrl(url);
      await navigator.clipboard.writeText(url);
      showToast("Share link copied to clipboard (expires in 7 days)", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not create share link", "info");
    } finally {
      setCreatingShare(false);
    }
  };

  const handleTestSms = async () => {
    setTestingSms(true);
    try {
      const result = await api.testSms(smsPhone);
      showToast(result.message, result.sent ? "success" : "info");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "SMS test failed", "info");
    } finally {
      setTestingSms(false);
    }
  };

  const handleTestSlack = async () => {
    setTestingSlack(true);
    try {
      const result = await api.testSlack();
      showToast(result.message, result.sent ? "success" : "info");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Slack test failed", "info");
    } finally {
      setTestingSlack(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await api.logout();
    } catch {
      /* ignore */
    }
    clearAuthToken();
    showToast("Signed out", "info");
  };

  return (
    <>
      <header className="page-header">
        <h1>Settings</h1>
        <p>Manage your bank connection, alerts, and demo preferences.</p>
      </header>

      <div className="settings-grid">
        <section className="card settings-section">
          <h3>Your profile</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Shown in the sidebar and used for reports. No login required — saved in
            this browser only until real auth is added.
          </p>
          <div className="profile-settings-form">
            <label>
              Your name
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="e.g. Jordan Lee"
              />
            </label>
            <label>
              Business name
              <input
                type="text"
                value={businessInput}
                onChange={(e) => setBusinessInput(e.target.value)}
                placeholder="e.g. Northwind Design Co."
              />
            </label>
            <label>
              Email (optional)
              <input
                type="email"
                value={profileEmailInput}
                onChange={(e) => setProfileEmailInput(e.target.value)}
                placeholder="you@business.com"
              />
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={saveProfile}>
              Save profile
            </button>
          </div>
        </section>

        <section className="card settings-section">
          <h3>Bank connection</h3>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading status…</p>
          ) : plaidStatus?.linked ? (
            <>
              <p className="settings-status settings-status--ok">
                Connected to{" "}
                <strong>
                  {plaidStatus.institution_name ??
                    plaidStatus.bank_name ??
                    bankMeta?.institutionName ??
                    "Your bank"}
                </strong>
                {plaidStatus.is_demo && " (demo)"}
              </p>
              <div style={{ marginTop: "0.5rem" }}>
                <SyncStatusBadge status={plaidStatus} />
              </div>
              {plaidStatus.last_sync_error && (
                <p style={{ color: "var(--critical)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
                  {plaidStatus.last_sync_error}
                </p>
              )}
              {bankMeta?.accountType && (
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", margin: "0.25rem 0 0" }}>
                  {bankMeta.accountType}
                </p>
              )}
              {bankMeta?.linkedAccounts && bankMeta.linkedAccounts.length > 0 && (
                <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
                  Linked: {bankMeta.linkedAccounts.map((a) => a.label).join(", ")}
                </p>
              )}
            </>
          ) : (
            <p className="settings-status settings-status--warn">No bank connected</p>
          )}
          <div className="settings-actions">
            <Link to="/onboarding/connect" className="btn btn-primary">
              {plaidStatus?.linked ? "Reconnect bank" : "Connect bank"}
            </Link>
            {plaidStatus?.linked && (
              <button
                type="button"
                className="btn"
                onClick={handleResync}
                disabled={syncing}
              >
                {syncing ? "Syncing…" : "Re-sync now"}
              </button>
            )}
            {isDemoMode() && (
              <span className="settings-badge">Demo mode</span>
            )}
          </div>
        </section>

        <section className="card settings-section">
          <h3>Appearance</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Switch between dark and light themes.
          </p>
          <div className="theme-toggle-row">
            <button
              type="button"
              className={`btn btn-sm ${theme === "dark" ? "btn-primary" : ""}`}
              onClick={() => setTheme("dark")}
            >
              Dark
            </button>
            <button
              type="button"
              className={`btn btn-sm ${theme === "light" ? "btn-primary" : ""}`}
              onClick={() => setTheme("light")}
            >
              Light
            </button>
          </div>
        </section>

        <section className="card settings-section">
          <h3>Share read-only report</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Generate a link for your accountant — forecast and alerts only, expires in 7 days.
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleCreateShareLink}
              disabled={creatingShare}
            >
              {creatingShare ? "Creating…" : "Create share link"}
            </button>
          </div>
          {shareUrl && (
            <p style={{ fontSize: "0.85rem", wordBreak: "break-all", marginTop: "0.75rem" }}>
              <code>{shareUrl}</code>
            </p>
          )}
        </section>

        <section className="card settings-section">
          <h3>SMS &amp; Slack alerts</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Test notification stubs — configure Twilio or Slack in <code>backend/.env</code>.
          </p>
          <div className="digest-settings">
            <input
              type="tel"
              placeholder="+1 555 0100"
              value={smsPhone}
              onChange={(e) => setSmsPhone(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleTestSms}
              disabled={testingSms || !smsPhone.trim()}
            >
              {testingSms ? "Sending…" : "Test SMS"}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleTestSlack}
              disabled={testingSlack}
            >
              {testingSlack ? "Sending…" : "Test Slack"}
            </button>
          </div>
        </section>

        <section className="card settings-section">
          <h3>Alert threshold</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Get warned when your projected balance drops below this amount.
          </p>
          <div className="threshold-input-row">
            <span>$</span>
            <input
              type="number"
              min={100}
              step={100}
              value={thresholdInput}
              onChange={(e) => setThresholdInput(e.target.value)}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={saveThreshold}>
              Save
            </button>
          </div>
        </section>

        <section className="card settings-section">
          <h3>Weekly email digest</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Monday morning summary — balance, runway, and upcoming risks.
          </p>
          <div className="digest-settings">
            <label className="digest-toggle">
              <input
                type="checkbox"
                checked={digestOn}
                onChange={(e) => setDigestOn(e.target.checked)}
              />
              Send weekly digest
            </label>
            <input
              type="email"
              placeholder="you@business.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              disabled={!digestOn}
            />
            <button type="button" className="btn btn-sm" onClick={saveDigest}>
              Save
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={sendDigestNow}
              disabled={sendingDigest || !emailInput.trim()}
            >
              {sendingDigest ? "Sending…" : "Send test digest"}
            </button>
          </div>
          <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: "0.75rem 0 0" }}>
            Requires <code>SENDGRID_API_KEY</code> and <code>SENDGRID_FROM_EMAIL</code> in{" "}
            <code>backend/.env</code>. Preview on{" "}
            <Link to="/alerts" style={{ color: "var(--accent)" }}>
              Alerts & Insights
            </Link>
            .
          </p>
        </section>

        <section className="card settings-section">
          <h3>Account status</h3>
          <ul className="settings-status-list">
            <li>
              Setup complete:{" "}
              <strong>{isSetupComplete() ? "Yes" : "No"}</strong>
            </li>
            <li>
              Mode:{" "}
              <strong>{isDemoMode() ? "Demo (sample data)" : "Connected"}</strong>
            </li>
            <li>
              Transactions synced:{" "}
              <strong>{plaidStatus?.transaction_count ?? 0}</strong>
            </li>
          </ul>
        </section>

        <section className="card settings-section settings-section--danger">
          <h3>Reset &amp; restart</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Refresh demo data or go through onboarding again to connect a different bank.
          </p>
          <div className="settings-actions">
            <button
              type="button"
              className="btn"
              onClick={handleResetDemo}
              disabled={resetting}
            >
              {resetting ? "Refreshing…" : "Refresh demo data"}
            </button>
            <button type="button" className="btn btn-danger" onClick={handleRestartOnboarding}>
              Restart onboarding
            </button>
            <button type="button" className="btn" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
