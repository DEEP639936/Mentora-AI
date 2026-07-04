import { create } from 'zustand';

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  earnedAt?: number;
}

const ALL_BADGES: Badge[] = [
  { id: 'first-chat', name: 'First Chat', description: 'Send your first message to Mentora AI', icon: '💬' },
  { id: 'chat-10', name: 'Conversationalist', description: 'Send 10 chat messages', icon: '🗣️' },
  { id: 'chat-50', name: 'Chat Master', description: 'Send 50 chat messages', icon: '🏆' },
  { id: 'first-quiz', name: 'Quiz Starter', description: 'Complete your first MCQ quiz', icon: '❓' },
  { id: 'quiz-perfect', name: 'Perfect Score', description: 'Score 100% on a quiz', icon: '💯' },
  { id: 'first-summary', name: 'Summarizer', description: 'Summarize your first text', icon: '📄' },
  { id: 'first-flashcard', name: 'Card Creator', description: 'Create your first flashcard deck', icon: '🃏' },
  { id: 'flashcard-100', name: 'Flashcard Pro', description: 'Review 100 flashcards', icon: '🎴' },
  { id: 'first-mindmap', name: 'Mind Mapper', description: 'Create your first mind map', icon: '🧠' },
  { id: 'first-plan', name: 'Planner', description: 'Create your first study plan', icon: '📅' },
  { id: 'streak-3', name: 'On Fire', description: '3-day study streak', icon: '🔥' },
  { id: 'streak-7', name: 'Week Warrior', description: '7-day study streak', icon: '⚡' },
  { id: 'streak-30', name: 'Unstoppable', description: '30-day study streak', icon: '🌟' },
  { id: 'xp-100', name: 'Century Club', description: 'Earn 100 XP', icon: '🎯' },
  { id: 'xp-500', name: 'XP Hunter', description: 'Earn 500 XP', icon: '🏹' },
  { id: 'xp-1000', name: 'XP Legend', description: 'Earn 1000 XP', icon: '👑' },
  { id: 'pomodoro-1', name: 'Focus Time', description: 'Complete your first Pomodoro session', icon: '⏱️' },
  { id: 'pomodoro-10', name: 'Deep Worker', description: 'Complete 10 Pomodoro sessions', icon: '🧘' },
  { id: 'pdf-chat', name: 'Doc Whisperer', description: 'Chat with a PDF document', icon: '📑' },
  { id: 'voice-input', name: 'Voice Activated', description: 'Use voice input for the first time', icon: '🎙️' },
];

interface GamificationState {
  xp: number;
  level: number;
  streak: number;
  lastStudyDate: string | null;
  badges: Badge[];
  stats: {
    chatMessages: number;
    quizzesTaken: number;
    summariesCreated: number;
    flashcardsReviewed: number;
    mindmapsCreated: number;
    plansCreated: number;
    pomodoroSessions: number;
    pdfChats: number;
    voiceInputs: number;
  };
  addXP: (amount: number) => void;
  recordStudyDay: () => void;
  earnBadge: (badgeId: string) => void;
  incrementStat: (stat: keyof GamificationState['stats']) => void;
  getLevelInfo: () => { current: number; xpInLevel: number; xpForNext: number; progress: number };
}

const XP_PER_LEVEL = 100;

function loadState(): Partial<GamificationState> {
  if (typeof window === 'undefined') return {};
  try {
    const data = localStorage.getItem('mentora-gamification');
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

function saveState(state: Partial<GamificationState>) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('mentora-gamification', JSON.stringify(state));
}

export const useGamificationStore = create<GamificationState>((set, get) => ({
  xp: 0,
  level: 1,
  streak: 0,
  lastStudyDate: null,
  badges: [],
  stats: {
    chatMessages: 0,
    quizzesTaken: 0,
    summariesCreated: 0,
    flashcardsReviewed: 0,
    mindmapsCreated: 0,
    plansCreated: 0,
    pomodoroSessions: 0,
    pdfChats: 0,
    voiceInputs: 0,
  },

  addXP: (amount) => {
    const state = get();
    const newXP = state.xp + amount;
    const newLevel = Math.floor(newXP / XP_PER_LEVEL) + 1;
    const updated = { xp: newXP, level: newLevel };
    saveState({ ...state, ...updated });
    set(updated);

    // Auto-earn badge checks
    if (newXP >= 100) get().earnBadge('xp-100');
    if (newXP >= 500) get().earnBadge('xp-500');
    if (newXP >= 1000) get().earnBadge('xp-1000');
  },

  recordStudyDay: () => {
    const today = new Date().toISOString().split('T')[0];
    const state = get();
    if (state.lastStudyDate === today) return; // Already recorded today

    let newStreak = state.streak;
    if (state.lastStudyDate) {
      const lastDate = new Date(state.lastStudyDate);
      const todayDate = new Date(today);
      const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        newStreak = state.streak + 1;
      } else if (diffDays > 1) {
        newStreak = 1;
      }
    } else {
      newStreak = 1;
    }

    const updated = { streak: newStreak, lastStudyDate: today };
    saveState({ ...state, ...updated });
    set(updated);

    // Auto-earn badge checks
    if (newStreak >= 3) get().earnBadge('streak-3');
    if (newStreak >= 7) get().earnBadge('streak-7');
    if (newStreak >= 30) get().earnBadge('streak-30');
  },

  earnBadge: (badgeId) => {
    const state = get();
    if (state.badges.some(b => b.id === badgeId)) return; // Already earned

    const badgeTemplate = ALL_BADGES.find(b => b.id === badgeId);
    if (!badgeTemplate) return;

    const newBadge = { ...badgeTemplate, earnedAt: Date.now() };
    const updated = { badges: [...state.badges, newBadge] };
    saveState({ ...state, ...updated });
    set(updated);
  },

  incrementStat: (stat) => {
    const state = get();
    const newStats = { ...state.stats, [stat]: state.stats[stat] + 1 };
    const updated = { stats: newStats };
    saveState({ ...state, ...updated });
    set(updated);

    // Auto-earn badge checks
    get().recordStudyDay();
    if (stat === 'chatMessages' && newStats.chatMessages === 1) get().earnBadge('first-chat');
    if (stat === 'chatMessages' && newStats.chatMessages >= 10) get().earnBadge('chat-10');
    if (stat === 'chatMessages' && newStats.chatMessages >= 50) get().earnBadge('chat-50');
    if (stat === 'quizzesTaken' && newStats.quizzesTaken === 1) get().earnBadge('first-quiz');
    if (stat === 'summariesCreated' && newStats.summariesCreated === 1) get().earnBadge('first-summary');
    if (stat === 'flashcardsReviewed' && newStats.flashcardsReviewed >= 100) get().earnBadge('flashcard-100');
    if (stat === 'mindmapsCreated' && newStats.mindmapsCreated === 1) get().earnBadge('first-mindmap');
    if (stat === 'plansCreated' && newStats.plansCreated === 1) get().earnBadge('first-plan');
    if (stat === 'pomodoroSessions' && newStats.pomodoroSessions === 1) get().earnBadge('pomodoro-1');
    if (stat === 'pomodoroSessions' && newStats.pomodoroSessions >= 10) get().earnBadge('pomodoro-10');
    if (stat === 'pdfChats' && newStats.pdfChats === 1) get().earnBadge('pdf-chat');
    if (stat === 'voiceInputs' && newStats.voiceInputs === 1) get().earnBadge('voice-input');
  },

  getLevelInfo: () => {
    const state = get();
    const xpInLevel = state.xp % XP_PER_LEVEL;
    const xpForNext = XP_PER_LEVEL;
    const progress = (xpInLevel / xpForNext) * 100;
    return { current: state.level, xpInLevel, xpForNext, progress };
  },
}));

// Initialize from localStorage on client
if (typeof window !== 'undefined') {
  const saved = loadState();
  if (saved.xp !== undefined) {
    useGamificationStore.setState({
      xp: saved.xp || 0,
      level: saved.level || 1,
      streak: saved.streak || 0,
      lastStudyDate: saved.lastStudyDate || null,
      badges: saved.badges || [],
      stats: saved.stats || useGamificationStore.getState().stats,
    });
  }
}
