import type { CompanionState, EntranceType } from './explorerTypes';

export const ALL_ENTRANCES: readonly EntranceType[] = [
  'jeep',
  'rope',
  'walking',
  'rope-swing',
] as const;

export const ENTRANCE_LABELS: Record<EntranceType, string> = {
  jeep: 'Expedition Jeep',
  rope: 'Rope Descent',
  walking: 'Walk In',
  'rope-swing': 'Rope Swing',
};

const STORAGE_LAST_ENTRANCE = 'museo_explorer_last_entrance';
const STORAGE_SEEN_SESSION = 'museo_explorer_session_arrived';
const STORAGE_SEEN_BAG = 'museo_explorer_seen_bag';

/**
 * Valid transitions for the centralized companion animation state machine.
 * Prevents conflicting sequences:
 * - Cannot start ARRIVING while SPEAKING, LISTENING, THINKING, or GOODBYE.
 * - GOODBYE must complete to HIDDEN before any new transition interrupts it.
 */
const ALLOWED_TRANSITIONS: Record<CompanionState, readonly CompanionState[]> = {
  HIDDEN: ['ARRIVING', 'IDLE'],
  ARRIVING: ['IDLE', 'WATCHING'],
  IDLE: [
    'ARRIVING',
    'WATCHING',
    'LISTENING',
    'THINKING',
    'SPEAKING',
    'REACTING',
    'CELEBRATING',
    'GOODBYE',
    'HIDDEN',
  ],
  WATCHING: [
    'ARRIVING',
    'IDLE',
    'LISTENING',
    'THINKING',
    'SPEAKING',
    'REACTING',
    'CELEBRATING',
    'GOODBYE',
    'HIDDEN',
  ],
  LISTENING: ['IDLE', 'WATCHING', 'THINKING', 'SPEAKING', 'REACTING', 'GOODBYE'],
  THINKING: ['SPEAKING', 'REACTING', 'CELEBRATING', 'IDLE', 'GOODBYE'],
  SPEAKING: ['IDLE', 'WATCHING', 'LISTENING', 'REACTING', 'CELEBRATING', 'GOODBYE'],
  REACTING: ['IDLE', 'WATCHING', 'LISTENING', 'THINKING', 'SPEAKING', 'CELEBRATING', 'GOODBYE'],
  CELEBRATING: ['IDLE', 'WATCHING', 'LISTENING', 'THINKING', 'SPEAKING', 'GOODBYE'],
  GOODBYE: ['HIDDEN'],
};

export function canTransition(from: CompanionState, to: CompanionState): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/**
 * Guarded transition helper. Returns `from` unchanged if transition is invalid.
 */
export function transitionCompanionState(
  from: CompanionState,
  to: CompanionState,
  options?: { force?: boolean }
): CompanionState {
  if (options?.force) return to;
  return canTransition(from, to) ? to : from;
}

/**
 * Smart entrance selector with frequency control:
 * - Cycles through all 4 entrances in a shuffled bag before repeating any one.
 * - Never picks the exact same entrance twice in a row.
 * - Stores state in sessionStorage so page re-renders never spam repeats.
 */
export function pickNextEntrance(exclude?: EntranceType | null): EntranceType {
  if (typeof window === 'undefined') return 'jeep';

  let lastEntrance: EntranceType | null = exclude ?? null;
  let remaining: EntranceType[] = [];

  try {
    const storedLast = window.sessionStorage.getItem(STORAGE_LAST_ENTRANCE) as EntranceType | null;
    if (!lastEntrance && storedLast && ALL_ENTRANCES.includes(storedLast)) {
      lastEntrance = storedLast;
    }
    const rawBag = window.sessionStorage.getItem(STORAGE_SEEN_BAG);
    if (rawBag) {
      const parsed = JSON.parse(rawBag);
      if (Array.isArray(parsed)) {
        remaining = parsed.filter((e): e is EntranceType =>
          ALL_ENTRANCES.includes(e)
        );
      }
    }
  } catch {
    // Ignore privacy/storage errors
  }

  if (remaining.length === 0) {
    remaining = [...ALL_ENTRANCES];
  }

  const candidates =
    lastEntrance && remaining.length > 1
      ? remaining.filter((e) => e !== lastEntrance)
      : remaining;

  const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? 'jeep';
  const nextBag = remaining.filter((e) => e !== picked);

  try {
    window.sessionStorage.setItem(STORAGE_LAST_ENTRANCE, picked);
    window.sessionStorage.setItem(STORAGE_SEEN_BAG, JSON.stringify(nextBag));
  } catch {
    // Ignore privacy/storage errors
  }

  return picked;
}

export function hasArrivedThisSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(STORAGE_SEEN_SESSION) === '1';
  } catch {
    return false;
  }
}

export function markArrivedThisSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_SEEN_SESSION, '1');
  } catch {
    // Ignore privacy/storage errors
  }
}
