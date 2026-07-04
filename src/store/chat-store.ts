import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  image?: string; // base64 image data
  imageName?: string; // original filename
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  mode: 'default' | 'eli5' | 'socratic' | 'exam-prep';
  createdAt: number;
  updatedAt: number;
}

interface ChatState {
  messages: ChatMessage[];
  addMessage: (message: ChatMessage) => void;
  clearMessages: () => void;
  isStreaming: boolean;
  setStreaming: (streaming: boolean) => void;
  mode: 'default' | 'eli5' | 'socratic' | 'exam-prep';
  setMode: (mode: 'default' | 'eli5' | 'socratic' | 'exam-prep') => void;

  // Chat History
  sessions: ChatSession[];
  activeSessionId: string | null;
  createSession: () => string;
  loadSession: (id: string) => void;
  deleteSession: (id: string) => void;
  saveCurrentSession: () => void;
  searchSessions: (query: string) => ChatSession[];
}

const STORAGE_KEY = 'mentora-chat-sessions';
const ACTIVE_KEY = 'mentora-active-session';

function loadSessions(): ChatSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveSessions(sessions: ChatSession[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // localStorage full — remove oldest sessions
    const trimmed = sessions.slice(-20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  }
}

function loadActiveSessionId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACTIVE_KEY);
}

function saveActiveSessionId(id: string | null) {
  if (typeof window === 'undefined') return;
  if (id) {
    localStorage.setItem(ACTIVE_KEY, id);
  } else {
    localStorage.removeItem(ACTIVE_KEY);
  }
}

function generateTitle(messages: ChatMessage[]): string {
  const first = messages.find(m => m.role === 'user');
  if (!first) return 'New Chat';
  const text = first.content.slice(0, 50);
  return text.length < first.content.length ? text + '...' : text;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  addMessage: (message) => {
    set((state) => {
      const newMessages = [...state.messages, message];
      // Auto-save after each message
      setTimeout(() => get().saveCurrentSession(), 100);
      return { messages: newMessages };
    });
  },
  clearMessages: () => set({ messages: [] }),
  isStreaming: false,
  setStreaming: (streaming) => set({ isStreaming: streaming }),
  mode: 'default',
  setMode: (mode) => set({ mode }),

  // Chat History — initialized empty to avoid SSR mismatch; hydrated below
  sessions: [],
  activeSessionId: null,

  createSession: () => {
    const id = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const { mode, messages } = get();

    // Save current session first if it has messages
    if (get().activeSessionId && messages.length > 0) {
      get().saveCurrentSession();
    }

    set({
      messages: [],
      activeSessionId: id,
      mode: 'default',
    });
    saveActiveSessionId(id);
    return id;
  },

  loadSession: (id) => {
    const { sessions } = get();
    const session = sessions.find(s => s.id === id);
    if (!session) return;

    // Save current session first
    get().saveCurrentSession();

    set({
      messages: session.messages,
      mode: session.mode,
      activeSessionId: id,
    });
    saveActiveSessionId(id);
  },

  deleteSession: (id) => {
    const { sessions, activeSessionId } = get();
    const newSessions = sessions.filter(s => s.id !== id);
    saveSessions(newSessions);

    if (activeSessionId === id) {
      set({
        sessions: newSessions,
        messages: [],
        activeSessionId: null,
      });
      saveActiveSessionId(null);
    } else {
      set({ sessions: newSessions });
    }
  },

  saveCurrentSession: () => {
    const { activeSessionId, messages, mode, sessions } = get();
    if (messages.length === 0) return;

    const now = Date.now();

    if (activeSessionId) {
      // Update existing session
      const idx = sessions.findIndex(s => s.id === activeSessionId);
      if (idx !== -1) {
        const updated = [...sessions];
        updated[idx] = {
          ...updated[idx],
          messages,
          mode,
          title: generateTitle(messages),
          updatedAt: now,
        };
        saveSessions(updated);
        set({ sessions: updated });
        return;
      }
    }

    // Create new session
    const newSession: ChatSession = {
      id: activeSessionId || `session_${now}_${Math.random().toString(36).slice(2, 8)}`,
      title: generateTitle(messages),
      messages,
      mode,
      createdAt: now,
      updatedAt: now,
    };

    const newSessions = [newSession, ...sessions].slice(0, 50); // Keep max 50 sessions
    saveSessions(newSessions);
    set({ sessions: newSessions, activeSessionId: newSession.id });
    saveActiveSessionId(newSession.id);
  },

  searchSessions: (query) => {
    const { sessions } = get();
    const q = query.toLowerCase();
    return sessions.filter(
      s => s.title.toLowerCase().includes(q) ||
           s.messages.some(m => m.content.toLowerCase().includes(q))
    );
  },
}));

// Hydrate from localStorage on client side only (avoids SSR mismatch)
if (typeof window !== 'undefined') {
  const savedSessions = loadSessions();
  const savedActiveId = loadActiveSessionId();
  useChatStore.setState({
    sessions: savedSessions,
    activeSessionId: savedActiveId,
  });
}
