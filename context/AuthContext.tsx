import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut,
} from '@react-native-firebase/auth';

type UserRole = 'parent' | 'sitter' | null;

interface AppUser {
  uid: string;
  phone: string;
  role: UserRole;
  profileComplete: boolean;
}

interface AuthContextType {
  user: AppUser | null;
  isLoading: boolean;
  hasSeenOnboarding: boolean;
  sendCode: (phoneNumber: string) => Promise<FirebaseAuthTypes.ConfirmationResult>;
  confirmCode: (confirmation: FirebaseAuthTypes.ConfirmationResult, code: string) => Promise<void>;
  logOut: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  setUserRole: (role: UserRole) => void;
  completeProfile: (profileData: Record<string, string>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEYS = {
  PROFILE: '@ff_profile',
  ONBOARDING: '@ff_onboarding',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  const firebaseAuth = getAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await loadProfile(firebaseUser);
        setUser(profile);

        if (profile.profileComplete) {
          setHasSeenOnboarding(true);
          await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING, 'true');
        }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });

    AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING).then((val) => {
      if (val === 'true') setHasSeenOnboarding(true);
    });

    return unsubscribe;
  }, []);

  const loadProfile = async (fbUser: FirebaseAuthTypes.User): Promise<AppUser> => {
    const stored = await AsyncStorage.getItem(`${STORAGE_KEYS.PROFILE}_${fbUser.uid}`);
    const profile = stored ? JSON.parse(stored) : {};
    return {
      uid: fbUser.uid,
      phone: fbUser.phoneNumber ?? '',
      role: profile.role ?? null,
      profileComplete: profile.profileComplete ?? false,
    };
  };

  const persistProfile = async (appUser: AppUser) => {
    setUser(appUser);
    await AsyncStorage.setItem(
      `${STORAGE_KEYS.PROFILE}_${appUser.uid}`,
      JSON.stringify({
        role: appUser.role,
        profileComplete: appUser.profileComplete,
      })
    );
  };

  const sendCode = async (phoneNumber: string) => {
    return signInWithPhoneNumber(firebaseAuth, phoneNumber);
  };

  const confirmCode = async (
    confirmation: FirebaseAuthTypes.ConfirmationResult,
    code: string
  ) => {
    setIsLoading(true);
    try {
      await confirmation.confirm(code);
    } catch (e) {
      setIsLoading(false);
      const errorCode = (e as { code?: string })?.code;
      switch (errorCode) {
        case 'auth/invalid-verification-code':
          throw new Error('That code is incorrect. Please try again.');
        case 'auth/session-expired':
          throw new Error('Code expired. Please request a new one.');
        default:
          throw new Error('Verification failed. Please try again.');
      }
    }
  };

  const logOut = async () => {
    await signOut(firebaseAuth);
    setHasSeenOnboarding(false);
    await AsyncStorage.removeItem(STORAGE_KEYS.ONBOARDING);
  };

  const completeOnboarding = async () => {
    setHasSeenOnboarding(true);
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING, 'true');
  };

  const setUserRole = (role: UserRole) => {
    if (user) {
      setUser({ ...user, role });
    }
  };

  const completeProfile = async (profileData: Record<string, string>) => {
    if (!user) return;
    const updated = { ...user, profileComplete: true };
    await persistProfile(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        hasSeenOnboarding,
        sendCode,
        confirmCode,
        logOut,
        completeOnboarding,
        setUserRole,
        completeProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
