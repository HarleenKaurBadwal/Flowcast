import { isSetupComplete } from "./userSettings";
import { hasCustomProfile } from "./userProfile";
import { getBankMeta } from "./onboardingStorage";

export function getOnboardingProgress(): number {
  let score = 0;
  if (isSetupComplete()) score += 35;
  if (getBankMeta()?.institutionName || getBankMeta()?.bankName) score += 20;
  if (hasCustomProfile()) score += 25;
  if (localStorage.getItem("flowcast_visited_forecast") === "true") score += 10;
  if (localStorage.getItem("flowcast_alert_threshold")) score += 10;
  return Math.min(100, score);
}

export function markForecastVisited(): void {
  localStorage.setItem("flowcast_visited_forecast", "true");
  window.dispatchEvent(new CustomEvent("flowcast-onboarding-progress"));
}
