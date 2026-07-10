import { api } from "../api/client";

export interface UserProfile {
  name: string;
  business: string;
  email: string;
}

const PROFILE_KEY = "flowcast_user_profile";

export const GENERIC_PROFILE: UserProfile = {
  name: "Business Owner",
  business: "Your Business",
  email: "",
};

export function getUserProfile(): UserProfile | null {
  const raw = localStorage.getItem(PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function setUserProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  window.dispatchEvent(new CustomEvent("flowcast-profile-updated"));
}

export function clearUserProfile(): void {
  localStorage.removeItem(PROFILE_KEY);
  window.dispatchEvent(new CustomEvent("flowcast-profile-updated"));
}

/** True when the user has explicitly saved their profile in Settings. */
export function hasCustomProfile(): boolean {
  return getUserProfile() !== null;
}

export async function fetchDefaultProfile(): Promise<UserProfile> {
  try {
    const me = await api.getMe();
    return {
      name: me.name,
      business: me.business,
      email: me.email,
    };
  } catch {
    return { ...GENERIC_PROFILE };
  }
}
