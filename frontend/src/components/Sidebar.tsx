import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { useUserProfile } from "./UserProfileContext";
import { getOnboardingProgress } from "../lib/onboardingProgress";
import "./Sidebar.css";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: "◫" },
  { to: "/forecast", label: "Cash Flow Forecast", icon: "◎" },
  { to: "/api-costs", label: "API Cost Optimizer", icon: "⚡" },
  { to: "/transactions", label: "Transactions", icon: "⇄" },
  { to: "/alerts", label: "Alerts & Insights", icon: "◉" },
  { to: "/settings", label: "Settings", icon: "⚙" },
];

export function Sidebar() {
  const { profile, loading } = useUserProfile();
  const [progress, setProgress] = useState(getOnboardingProgress());

  useEffect(() => {
    const refresh = () => setProgress(getOnboardingProgress());
    window.addEventListener("flowcast-onboarding-progress", refresh);
    window.addEventListener("flowcast-profile-updated", refresh);
    return () => {
      window.removeEventListener("flowcast-onboarding-progress", refresh);
      window.removeEventListener("flowcast-profile-updated", refresh);
    };
  }, []);

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <NavLink to="/dashboard">
          <span className="brand-mark">F</span>
          <span className="brand-name">Flowcast</span>
        </NavLink>
      </div>
      {progress < 100 && (
        <div className="sidebar-progress">
          <div className="sidebar-progress-label">
            <span>Setup</span>
            <strong>{progress}%</strong>
          </div>
          <div className="sidebar-progress-bar">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      <nav className="sidebar-nav">
        {links.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <span className="link-icon">{l.icon}</span>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <p className="sidebar-user">{loading ? "…" : profile.name}</p>
        <p className="sidebar-meta">{profile.business}</p>
        <NavLink to="/settings" className="sidebar-edit-profile">
          Edit profile
        </NavLink>
        <NavLink to="/login" className="sidebar-edit-profile">
          Sign in
        </NavLink>
      </div>
    </aside>
  );
}
