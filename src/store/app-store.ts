import { create } from 'zustand';

export type FeaturePage = 'chat' | 'summarize' | 'mcq' | 'mindmap' | 'code-explainer' | 'url-fetch' | 'flashcards' | 'study-planner' | 'dashboard' | 'settings' | 'pomodoro';

export interface UserProfile {
  name: string;
  email: string;
  avatar?: string;
  isLoggedIn: boolean;
}

interface AppState {
  activeFeature: FeaturePage;
  setActiveFeature: (feature: FeaturePage) => void;
  language: string;
  setLanguage: (lang: string) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  user: UserProfile;
  setUser: (user: UserProfile) => void;
  logout: () => void;
  _hydrated: boolean;
}

const defaultUser: UserProfile = {
  name: '',
  email: '',
  isLoggedIn: false,
};

function loadUser(): UserProfile {
  if (typeof window === 'undefined') return defaultUser;
  try {
    const data = localStorage.getItem('mentora-user');
    return data ? JSON.parse(data) : defaultUser;
  } catch {
    return defaultUser;
  }
}

function saveUser(user: UserProfile) {
  if (typeof window === 'undefined') return;
  if (user.isLoggedIn) {
    localStorage.setItem('mentora-user', JSON.stringify(user));
  } else {
    localStorage.removeItem('mentora-user');
  }
}

export const useAppStore = create<AppState>((set) => ({
  activeFeature: 'chat',
  setActiveFeature: (feature) => set({ activeFeature: feature }),
  language: 'en',
  setLanguage: (lang) => {
    if (typeof window !== 'undefined') localStorage.setItem('mentora-language', lang);
    set({ language: lang });
  },
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  user: defaultUser,
  setUser: (user) => {
    saveUser(user);
    set({ user });
  },
  logout: () => {
    saveUser(defaultUser);
    set({ user: defaultUser });
  },
  _hydrated: false,
}));

// Hydrate from localStorage on client side only (avoids SSR mismatch)
if (typeof window !== 'undefined') {
  const savedLang = localStorage.getItem('mentora-language') || 'en';
  const savedUser = loadUser();
  useAppStore.setState({
    language: savedLang,
    user: savedUser,
    _hydrated: true,
  });
}
