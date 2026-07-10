import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { setAuthToken } from "../lib/auth";
import { useUserProfile } from "../components/UserProfileContext";
import { useToast } from "../components/Toast";
import { getActiveAccountId } from "../lib/activeAccount";

export function LoginPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { updateProfile } = useUserProfile();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !name.trim() || !business.trim()) {
      showToast("Fill in all fields to continue", "info");
      return;
    }
    setLoading(true);
    try {
      const result = await api.login({
        email: email.trim(),
        name: name.trim(),
        business: business.trim(),
        account_id: getActiveAccountId(),
      });
      setAuthToken(result.token);
      updateProfile({
        email: result.user.email,
        name: result.user.name,
        business: result.user.business,
      });
      showToast("Signed in — session saved for 30 days", "success");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Sign in failed", "info");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card card">
        <h1>Sign in to Flowcast</h1>
        <p style={{ color: "var(--text-muted)" }}>
          Lightweight session auth — no password required for the demo. Your profile syncs to this
          browser.
        </p>
        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@business.com"
              required
            />
          </label>
          <label>
            Your name
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jordan Lee"
              required
            />
          </label>
          <label>
            Business
            <input
              type="text"
              value={business}
              onChange={(e) => setBusiness(e.target.value)}
              placeholder="Northwind Design Co."
              required
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Signing in…" : "Continue"}
          </button>
        </form>
        <p style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
          <Link to="/dashboard" style={{ color: "var(--accent)" }}>
            Skip for now →
          </Link>
        </p>
      </div>
    </div>
  );
}
