import { create } from 'zustand';
import { User } from 'firebase/auth';
import { UserProfile } from '../types/resume';

interface AuthState {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authModalOpen: boolean;
  setFirebaseUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setAuthReady: (ready: boolean) => void;
  setAuthModalOpen: (open: boolean) => void;
  updateCredits: (credits: number) => void;
  updatePlan: (plan: 'free' | 'pro', credits: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  firebaseUser: null,
  profile: null,
  authReady: false,
  authModalOpen: false,
  setFirebaseUser: (firebaseUser) => set({ firebaseUser }),
  setProfile: (profile) => set({ profile }),
  setAuthReady: (authReady) => set({ authReady }),
  setAuthModalOpen: (authModalOpen) => set({ authModalOpen }),
  updateCredits: (credits) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, credits } : null,
    })),
  updatePlan: (plan, credits) =>
    set((state) => ({
      profile: state.profile ? { ...state.profile, plan, credits } : null,
    })),
}));
