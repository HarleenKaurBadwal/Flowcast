import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  fetchDefaultProfile,
  getUserProfile,
  setUserProfile as persistProfile,
  type UserProfile,
} from "../lib/userProfile";

interface UserProfileContextValue {
  profile: UserProfile;
  loading: boolean;
  isCustomized: boolean;
  updateProfile: (profile: UserProfile) => void;
}

const UserProfileContext = createContext<UserProfileContextValue | null>(null);

export function UserProfileProvider({ children }: { children: ReactNode }) {
  const saved = getUserProfile();
  const [profile, setProfile] = useState<UserProfile | null>(saved);
  const [loading, setLoading] = useState(!saved);

  useEffect(() => {
    if (getUserProfile()) {
      setProfile(getUserProfile());
      setLoading(false);
      return;
    }
    fetchDefaultProfile().then((defaults) => {
      setProfile(defaults);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const onUpdate = () => {
      const next = getUserProfile();
      if (next) setProfile(next);
    };
    window.addEventListener("flowcast-profile-updated", onUpdate);
    return () => window.removeEventListener("flowcast-profile-updated", onUpdate);
  }, []);

  const updateProfile = useCallback((next: UserProfile) => {
    persistProfile(next);
    setProfile(next);
  }, []);

  if (!profile) {
    return null;
  }

  return (
    <UserProfileContext.Provider
      value={{
        profile,
        loading,
        isCustomized: getUserProfile() !== null,
        updateProfile,
      }}
    >
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  const ctx = useContext(UserProfileContext);
  if (!ctx) throw new Error("useUserProfile must be used within UserProfileProvider");
  return ctx;
}
