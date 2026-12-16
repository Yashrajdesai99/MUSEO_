import { create } from 'zustand';

export type PerformanceMode = 'high' | 'performance';
export type AiTutorId = 'explorer' | 'pexelbaba';

const AI_TUTOR_STORAGE_KEY = 'museo_ai_tutor';

interface AppState {
  audioMuted: boolean;
  performanceMode: PerformanceMode;
  aiTutor: AiTutorId;
  searchModalOpen: boolean;
  shortcutsModalOpen: boolean;
  activeEntityId: string | null;

  soundBoost: boolean;
  toggleAudio: () => void;
  setAudioMuted: (muted: boolean) => void;
  setAiTutor: (tutor: AiTutorId) => void;
  hydrateAiTutor: () => void;
  toggleSoundBoost: () => void;
  setSoundBoost: (boost: boolean) => void;
  setPerformanceMode: (mode: PerformanceMode) => void;
  openSearchModal: () => void;
  closeSearchModal: () => void;
  toggleSearchModal: () => void;
  openShortcutsModal: () => void;
  closeShortcutsModal: () => void;
  toggleShortcutsModal: () => void;
  openEntityModal: (id: string) => void;
  closeEntityModal: () => void;
}

// Always initialize deterministically so SSR HTML matches first client render;
// GlobalSoundProvider hydrates saved preferences from localStorage after mount.
export const useAppStore = create<AppState>((set) => ({
  audioMuted: true,
  soundBoost: false,
  performanceMode: 'high',
  aiTutor: 'explorer',
  searchModalOpen: false,
  shortcutsModalOpen: false,
  activeEntityId: null,

  setAiTutor: (aiTutor) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(AI_TUTOR_STORAGE_KEY, aiTutor);
      } catch {
        /* ignore */
      }
    }
    set({ aiTutor });
  },
  hydrateAiTutor: () => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(AI_TUTOR_STORAGE_KEY);
      if (saved === 'explorer' || saved === 'pexelbaba') {
        set({ aiTutor: saved });
      }
    } catch {
      /* ignore */
    }
  },

  toggleAudio: () =>
    set((s) => {
      const next = !s.audioMuted;
      if (typeof window !== 'undefined') {
        localStorage.setItem('museo_sound_pref', next ? 'muted' : 'enabled');
      }
      return { audioMuted: next };
    }),
  setAudioMuted: (audioMuted) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('museo_sound_pref', audioMuted ? 'muted' : 'enabled');
    }
    set({ audioMuted });
  },
  toggleSoundBoost: () =>
    set((s) => {
      const next = !s.soundBoost;
      if (typeof window !== 'undefined') {
        localStorage.setItem('museo_sound_boost', next ? 'on' : 'off');
      }
      return { soundBoost: next };
    }),
  setSoundBoost: (soundBoost) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('museo_sound_boost', soundBoost ? 'on' : 'off');
    }
    set({ soundBoost });
  },
  setPerformanceMode: (performanceMode) => set({ performanceMode }),
  openSearchModal: () => set({ searchModalOpen: true }),
  closeSearchModal: () => set({ searchModalOpen: false }),
  toggleSearchModal: () => set((s) => ({ searchModalOpen: !s.searchModalOpen })),
  openShortcutsModal: () => set({ shortcutsModalOpen: true }),
  closeShortcutsModal: () => set({ shortcutsModalOpen: false }),
  toggleShortcutsModal: () => set((s) => ({ shortcutsModalOpen: !s.shortcutsModalOpen })),
  openEntityModal: (id) => set({ activeEntityId: id }),
  closeEntityModal: () => set({ activeEntityId: null }),
}));
