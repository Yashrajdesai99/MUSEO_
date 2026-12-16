'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/stores/useAppStore';
import { useGlobalSound } from '@/hooks/useGlobalSound';
import { ExplorerGLBStage } from './ExplorerGLBStage';
import { ExplorerAvatarBadge } from './ExplorerAvatarBadge';
import { PexelbabaSprite } from './PexelbabaSprite';
import {
  ALL_EXPRESSIONS,
  EXPRESSION_CONFIGS,
} from './explorerExpressions';
import {
  ALL_ENTRANCES,
  ENTRANCE_LABELS,
  hasArrivedThisSession,
  markArrivedThisSession,
  pickNextEntrance,
  transitionCompanionState,
} from './explorerStateMachine';
import {
  getContextualGreeting,
  getSuggestedQuestions,
  queryMuseumExplorer,
  resolvePageContext,
  type ExplorerBrainAdapter,
} from './museumKnowledgeEngine';
import { useExplorerVoice } from './useExplorerVoice';
import type {
  CompanionState,
  EntranceType,
  ExplorerMessage,
  FacialExpression,
  GestureType,
} from './explorerTypes';

export interface MuseoExplorerCompanionProps {
  /** Optional external AI endpoint adapter (defaults to verified local museum catalog engine). */
  brainAdapter?: ExplorerBrainAdapter;
}

/**
 * Interactive 2D animated MUSEO Master Explorer Companion.
 *
 * Lives in the bottom-right viewport corner with zero extra WebGL contexts:
 * - 4 cinematic entrances (Expedition Jeep, Rope Descent, Walking, Rope Swing)
 * - Living idle behavior (breathing, random blinks, weight shift, micro-gestures)
 * - Bounded eye & head pointer tracking (mouse + touch glance fallback)
 * - 12 smooth facial expressions with matching body gestures
 * - Grounded MUSEO knowledge Q&A with follow-up memory & context awareness
 * - Optional Web Speech TTS (lip-sync driven by word boundaries) & STT mic input
 * - Signature goodbye sequence (salute → smile/wave → turn → walk out)
 */
export function MuseoExplorerCompanion({
  brainAdapter,
}: MuseoExplorerCompanionProps) {
  const pathname = usePathname();
  const { playClick, playToggle } = useGlobalSound();

  const searchModalOpen = useAppStore((s) => s.searchModalOpen);
  const shortcutsModalOpen = useAppStore((s) => s.shortcutsModalOpen);
  const activeEntityId = useAppStore((s) => s.activeEntityId);
  const openSearchModal = useAppStore((s) => s.openSearchModal);
  const aiTutor = useAppStore((s) => s.aiTutor);
  const hydrateAiTutor = useAppStore((s) => s.hydrateAiTutor);
  const isPexelbaba = aiTutor === 'pexelbaba';
  const tutorName = isPexelbaba ? 'Pexelbaba' : 'Explorer';

  useEffect(() => {
    hydrateAiTutor();
  }, [hydrateAiTutor]);

  const pageContext = useMemo(
    () => resolvePageContext(pathname, activeEntityId),
    [pathname, activeEntityId]
  );

  const [state, setState] = useState<CompanionState>('HIDDEN');
  const [entranceType, setEntranceType] = useState<EntranceType>('jeep');
  const [expression, setExpression] = useState<FacialExpression>('neutral');
  const [gesture, setGesture] = useState<GestureType>('none');
  const [expanded, setExpanded] = useState(false);
  const [showRigControls, setShowRigControls] = useState(false);
  const [bubbleDismissed, setBubbleDismissed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isSpeechTextPulse, setIsSpeechTextPulse] = useState(false);
  const [lipSyncPulse, setLipSyncPulse] = useState(0);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ExplorerMessage[]>([]);
  const [suggested, setSuggested] = useState<string[]>(() =>
    getSuggestedQuestions(pageContext)
  );
  const [lastReferencedEntityId, setLastReferencedEntityId] = useState<
    string | null
  >(null);

  const reactionTimerRef = useRef<number | null>(null);
  const textSpeechTimerRef = useRef<number | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const pendingGoodbyeRef = useRef(false);

  const hiddenOnRoute =
    pathname === '/login' || pathname?.startsWith('/snapshots');
  const modalObstructing =
    searchModalOpen || shortcutsModalOpen || activeEntityId !== null;
  const isHallRoute = Boolean(pathname?.startsWith('/hall'));

  // Track prefers-reduced-motion live
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Update contextual greeting & suggestions when route or active exhibit changes
  useEffect(() => {
    setBubbleDismissed(false);
    setSuggested(getSuggestedQuestions(pageContext));
  }, [pageContext]);

  const clearTimers = useCallback(() => {
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = null;
    }
    if (textSpeechTimerRef.current !== null) {
      window.clearTimeout(textSpeechTimerRef.current);
      textSpeechTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const applyExpression = useCallback(
    (expr: FacialExpression, overrideGesture?: GestureType, autoReturnIdle = true) => {
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
        reactionTimerRef.current = null;
      }
      const cfg = EXPRESSION_CONFIGS[expr];
      setExpression(expr);
      setGesture(overrideGesture ?? cfg.defaultGesture);

      if (autoReturnIdle && cfg.durationMs !== null) {
        reactionTimerRef.current = window.setTimeout(() => {
          setExpression('neutral');
          setGesture('none');
          setState((prev) =>
            prev === 'REACTING' || prev === 'CELEBRATING'
              ? transitionCompanionState(prev, 'IDLE')
              : prev
          );
        }, cfg.durationMs);
      }
    },
    []
  );

  // Voice & lip-sync hook
  const sendQuestionRef = useRef<(q: string) => void>(() => {});
  const voice = useExplorerVoice({
    onTranscriptFinal: (transcript) => {
      sendQuestionRef.current(transcript);
    },
    onSpeakStart: () => {
      setState((prev) => transitionCompanionState(prev, 'SPEAKING'));
      setExpression('explaining');
      setGesture('present');
    },
    onWordBoundary: () => {
      setLipSyncPulse((n) => n + 1);
    },
    onSpeakEnd: () => {
      setIsSpeechTextPulse(false);
      if (pendingGoodbyeRef.current) {
        pendingGoodbyeRef.current = false;
        setExpanded(false);
        setShowRigControls(false);
        setState((prev) => transitionCompanionState(prev, 'GOODBYE', { force: true }));
        setExpression('goodbye');
        setGesture('salute');
        return;
      }
      setState((prev) =>
        prev === 'SPEAKING' ? transitionCompanionState(prev, 'IDLE') : prev
      );
      setExpression((prev) => (prev === 'explaining' ? 'neutral' : prev));
      setGesture((prev) => (prev === 'present' ? 'none' : prev));
    },
  });

  // Sync voice listening state directly to character animation state
  useEffect(() => {
    if (voice.isListening) {
      setState((prev) => transitionCompanionState(prev, 'LISTENING'));
      setExpression('listening');
      setGesture('cup-ear');
    } else if (state === 'LISTENING') {
      setState((prev) => transitionCompanionState(prev, 'IDLE'));
      setExpression('neutral');
      setGesture('none');
    }
  }, [voice.isListening, state]);

  const handleArrivalComplete = useCallback(() => {
    setState((prev) => transitionCompanionState(prev, 'IDLE'));
    setExpression('happy');
    setGesture('wave');
    reactionTimerRef.current = window.setTimeout(() => {
      setExpression('neutral');
      setGesture('none');
    }, 1800);
  }, []);

  const handleGoodbyeComplete = useCallback(() => {
    pendingGoodbyeRef.current = false;
    setExpanded(false);
    setShowRigControls(false);
    setExpression('neutral');
    setGesture('none');
    setState('HIDDEN');
    window.setTimeout(() => {
      launcherRef.current?.focus();
    }, 0);
  }, []);

  // Preload-safe launcher & character refs handled inside ExplorerSpriteStage

  // Trigger a clean initial greeting bubble on first arrival (respects session)
  useEffect(() => {
    if (hiddenOnRoute || modalObstructing || state !== 'HIDDEN') return;
    if (hasArrivedThisSession()) return;
    markArrivedThisSession();
    const chosen = pickNextEntrance();
    setEntranceType(chosen);
    setState('ARRIVING');
    setExpression('excited');
    setGesture('none');
  }, [hiddenOnRoute, modalObstructing, state]);

  // Complete ARRIVING / GOODBYE transitions when Pexelbaba 2D sprite stage is active
  useEffect(() => {
    if (!isPexelbaba) return;
    if (state === 'ARRIVING') {
      const t = window.setTimeout(handleArrivalComplete, reducedMotion ? 80 : 450);
      return () => window.clearTimeout(t);
    }
    if (state === 'GOODBYE') {
      const t = window.setTimeout(handleGoodbyeComplete, reducedMotion ? 80 : 320);
      return () => window.clearTimeout(t);
    }
  }, [isPexelbaba, state, reducedMotion, handleArrivalComplete, handleGoodbyeComplete]);

  // Keep conversation scrolled to newest reply
  useEffect(() => {
    if (expanded) {
      scrollEndRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [expanded, messages.length, reducedMotion]);

  // Ensure initial welcome message exists when expanded for the first time
  const ensureWelcomeMessage = useCallback(() => {
    setMessages((prev) => {
      if (prev.length > 0) return prev;
      return [
        {
          id: 'welcome',
          role: 'explorer',
          text: getContextualGreeting(pageContext),
          expression: 'happy',
          timestamp: Date.now(),
          suggestedFollowUps: getSuggestedQuestions(pageContext),
        },
      ];
    });
  }, [pageContext]);

  const handleSummon = useCallback(() => {
    playToggle(true);
    const chosen = pickNextEntrance(entranceType);
    setEntranceType(chosen);
    setBubbleDismissed(false);
    ensureWelcomeMessage();
    setState((prev) => transitionCompanionState(prev, 'ARRIVING'));
    setExpression('excited');
    setGesture('none');
  }, [ensureWelcomeMessage, entranceType, playToggle]);

  const handleReplayEntrance = useCallback(
    (type: EntranceType) => {
      if (state === 'SPEAKING' || state === 'GOODBYE' || state === 'THINKING') {
        voice.stopSpeaking();
      }
      playClick();
      setEntranceType(type);
      setState('ARRIVING');
      setExpression('excited');
      setGesture('none');
    },
    [playClick, state, voice]
  );

  const handleOpenPanel = useCallback(() => {
    playToggle(true);
    ensureWelcomeMessage();
    setExpanded(true);
    setBubbleDismissed(true);
    if (state === 'IDLE' || state === 'WATCHING') {
      setState('REACTING');
      applyExpression('happy', 'wave');
    }
  }, [applyExpression, ensureWelcomeMessage, playToggle, state]);

  const handleMinimize = useCallback(() => {
    playToggle(false);
    voice.stopListening();
    setExpanded(false);
    setShowRigControls(false);
    setState((prev) =>
      prev === 'SPEAKING' ? prev : transitionCompanionState(prev, 'IDLE')
    );
  }, [playToggle, voice]);

  const handleGoodbye = useCallback(() => {
    playToggle(false);
    clearTimers();
    voice.stopListening();
    voice.stopSpeaking();
    setIsSpeechTextPulse(false);
    setExpanded(false);
    setShowRigControls(false);
    setState((prev) => transitionCompanionState(prev, 'GOODBYE', { force: true }));
    setExpression('goodbye');
    setGesture('salute');
  }, [clearTimers, playToggle, voice]);

  // Escape closes expanded panel or dismisses bubble cleanly
  useEffect(() => {
    if (!expanded || modalObstructing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleMinimize();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded, handleMinimize, modalObstructing]);

  const handleSendQuestion = useCallback(
    async (raw: string) => {
      const q = raw.trim();
      if (!q || state === 'GOODBYE') return;

      playClick();
      voice.stopListening();
      voice.stopSpeaking();
      setInputText('');
      setExpanded(true);
      setBubbleDismissed(true);

      const userMsg: ExplorerMessage = {
        id: `v-${Date.now()}`,
        role: 'visitor',
        text: q,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);

      // Real async THINKING phase — no fake timer delays
      setState((prev) => transitionCompanionState(prev, 'THINKING', { force: true }));
      setExpression('thinking');
      setGesture('chin-think');

      const reply = await queryMuseumExplorer(
        q,
        pageContext,
        lastReferencedEntityId,
        [...messages, userMsg],
        brainAdapter
      );

      if (reply.referencedEntityId) {
        setLastReferencedEntityId(reply.referencedEntityId);
      }

      const explorerMsg: ExplorerMessage = {
        id: `e-${Date.now() + 1}`,
        role: 'explorer',
        text: reply.text,
        expression: reply.expression,
        timestamp: Date.now(),
        action: reply.action,
        suggestedFollowUps: reply.suggestedFollowUps,
      };
      setMessages((prev) => [...prev, explorerMsg]);
      if (reply.suggestedFollowUps?.length) {
        setSuggested(reply.suggestedFollowUps);
      }

      if (reply.triggersGoodbye) {
        if (autoSpeak && voice.ttsSupported) {
          pendingGoodbyeRef.current = true;
          voice.speak(reply.text);
        } else {
          window.setTimeout(() => {
            handleGoodbye();
          }, 1200);
        }
        return;
      }

      // Sync facial expression & speaking cadence to actual response arrival
      const nextState: CompanionState = reply.triggersCelebrate
        ? 'CELEBRATING'
        : 'SPEAKING';
      setState((prev) => transitionCompanionState(prev, nextState, { force: true }));
      applyExpression(reply.expression, reply.gesture, !autoSpeak);

      if (autoSpeak && voice.ttsSupported) {
        voice.speak(reply.text);
      } else {
        // Brief, bounded text-speaking cadence proportional to reply length (max 2.2s)
        setIsSpeechTextPulse(true);
        const pulseMs = Math.min(2200, Math.max(850, reply.text.length * 16));
        textSpeechTimerRef.current = window.setTimeout(() => {
          setIsSpeechTextPulse(false);
          setState((prev) =>
            prev === 'SPEAKING' || prev === 'CELEBRATING'
              ? transitionCompanionState(prev, 'IDLE')
              : prev
          );
        }, pulseMs);
      }
    },
    [
      applyExpression,
      autoSpeak,
      brainAdapter,
      handleGoodbye,
      lastReferencedEntityId,
      messages,
      pageContext,
      playClick,
      state,
      voice,
    ]
  );

  sendQuestionRef.current = (q: string) => {
    void handleSendQuestion(q);
  };

  if (hiddenOnRoute || modalObstructing) {
    return null;
  }

  // Offset cleanly above MuseumRadar floor plan on /hall
  const positionClass = isHallRoute
    ? 'bottom-[238px] sm:bottom-[260px] right-3 sm:right-5'
    : 'bottom-4 sm:bottom-5 right-3 sm:right-5';

  const contextualBubble = getContextualGreeting(pageContext);

  return (
    <div
      className={`fixed ${positionClass} z-[9980] flex flex-col items-end pointer-events-none max-w-[calc(100vw-24px)]`}
    >
      {state === 'HIDDEN' ? (
        <button
          ref={launcherRef}
          type="button"
          onClick={handleSummon}
          aria-label={`Summon MUSEO ${tutorName}`}
          className="pointer-events-auto group flex items-center gap-2.5 min-h-[48px] pl-1.5 pr-4 py-1.5 bg-[#0A0A0A]/96 hover:bg-[#171717] text-[#EDE9E0] border border-white/25 hover:border-[#FFD400] transition-colors cursor-pointer"
        >
          <span className="w-9 h-9 bg-[#171717] border border-white/15 flex items-center justify-center shrink-0 overflow-hidden">
            {isPexelbaba ? (
              <PexelbabaSprite size={36} reducedMotion={reducedMotion} />
            ) : (
              <ExplorerAvatarBadge className="w-9 h-9" />
            )}
          </span>
          <span className="flex flex-col items-start leading-none text-left">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFD400]">
              {tutorName}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#EDE9E0]/65 mt-1 group-hover:text-[#EDE9E0]">
              {isPexelbaba ? 'Ask Tutor' : 'Ask Guide'}
            </span>
          </span>
          <span aria-hidden="true" className="w-1.5 h-1.5 bg-[#FFD400] ml-1 shrink-0" />
        </button>
      ) : (
        <div
          className={`flex items-end gap-2.5 ${
            expanded ? 'flex-col sm:flex-row-reverse' : 'flex-row-reverse'
          }`}
        >
          {/* ─── PURE PROCEDURAL HI-BIT 2D CANVAS CHARACTER STAGE ─── */}
          <div className="relative flex flex-col items-end shrink-0">
            {/* Compact contextual speech bubble while minimized & idle */}
            {!expanded &&
              !bubbleDismissed &&
              state !== 'ARRIVING' &&
              state !== 'GOODBYE' && (
                <div className="pointer-events-auto absolute right-[150px] sm:right-[188px] bottom-[112px] sm:bottom-[152px] w-[200px] sm:w-[235px] bg-[#0A0A0A]/96 text-[#EDE9E0] border border-white/25 p-2.5 explorer-panel-enter">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleOpenPanel}
                      className="text-left font-sans text-[11px] leading-snug text-[#EDE9E0]/88 hover:text-[#FFD400] transition-colors cursor-pointer"
                    >
                      {contextualBubble}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBubbleDismissed(true)}
                      aria-label="Dismiss tip"
                      className="text-[#EDE9E0]/45 hover:text-[#FFD400] font-mono text-xs leading-none px-1 cursor-pointer shrink-0"
                    >
                      ×
                    </button>
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute -right-[5px] bottom-3 w-2 h-2 bg-[#0A0A0A] border-r border-b border-white/25 -rotate-45"
                  />
                </div>
              )}

            {/* Wide canvas during Jeep/Rope/Walk/Goodbye so nothing ever clips */}
            <div
              className={`relative flex items-end justify-end ${
                isPexelbaba
                  ? expanded
                    ? 'w-[196px] h-[196px]'
                    : 'w-[256px] h-[256px]'
                  : !expanded || state === 'ARRIVING' || state === 'GOODBYE'
                  ? 'w-[min(430px,calc(100vw-24px))] h-[min(322px,62vh)] sm:w-[460px] sm:h-[345px]'
                  : 'w-[186px] h-[222px] sm:w-[216px] sm:h-[260px]'
              }`}
            >
              {isPexelbaba ? (
                <div
                  className={`flex items-center justify-center ${
                    !reducedMotion ? 'explorer-idle-float' : ''
                  } ${
                    state === 'ARRIVING'
                      ? 'explorer-panel-enter'
                      : state === 'GOODBYE'
                      ? 'opacity-0 scale-95 transition-all duration-300'
                      : ''
                  }`}
                >
                  <PexelbabaSprite
                    size={expanded ? 196 : 256}
                    reducedMotion={reducedMotion}
                  />
                </div>
              ) : (
                <ExplorerGLBStage
                  state={state}
                  entranceType={entranceType}
                  expression={expression}
                  gesture={gesture}
                  isSpeakingAudio={voice.isSpeaking}
                  isSpeechTextPulse={isSpeechTextPulse}
                  lipSyncPulse={lipSyncPulse}
                  pointerEnabled={state !== 'GOODBYE' && !modalObstructing}
                  reducedMotion={reducedMotion}
                  wideStage={
                    !expanded || state === 'ARRIVING' || state === 'GOODBYE'
                  }
                  onArrivalComplete={handleArrivalComplete}
                  onGoodbyeComplete={handleGoodbyeComplete}
                  className="w-full h-full"
                />
              )}

              {/* Tight clickable hitbox strictly over the standing explorer (never blocks museum 3D!) */}
              <button
                type="button"
                onClick={() => {
                  if (state === 'GOODBYE') return;
                  if (expanded) {
                    setState('REACTING');
                    applyExpression('happy', 'wave');
                  } else {
                    handleOpenPanel();
                  }
                }}
                aria-label={
                  expanded
                    ? `Say hello to MUSEO ${tutorName}`
                    : `Open MUSEO ${tutorName} Companion`
                }
                title={`State: ${state} · Expression: ${EXPRESSION_CONFIGS[expression].label}`}
                className={`pointer-events-auto absolute bottom-4 bg-transparent border-0 p-0 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#FFD400] ${
                  isPexelbaba
                    ? 'inset-2'
                    : !expanded || state === 'ARRIVING' || state === 'GOODBYE'
                    ? 'right-[14%] w-[34%] h-[78%]'
                    : 'inset-x-6 top-4'
                }`}
              />
            </div>

            {/* Tiny live status tag underneath boots */}
            {!expanded && state !== 'GOODBYE' && (
              <div className="pointer-events-auto flex items-center gap-1 mr-6 sm:mr-10 -mt-2 bg-[#0A0A0A]/92 border border-white/20 px-2 py-0.5">
                <span className="w-1.5 h-1.5 bg-[#FFD400]" />
                <button
                  type="button"
                  onClick={handleOpenPanel}
                  className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-[#EDE9E0] hover:text-[#FFD400] cursor-pointer"
                >
                  {state === 'ARRIVING'
                    ? isPexelbaba
                      ? 'Pip Arriving'
                      : ENTRANCE_LABELS[entranceType]
                    : `Ask ${tutorName}`}
                </button>
                <button
                  type="button"
                  onClick={handleGoodbye}
                  aria-label="Say goodbye to Explorer"
                  title="Goodbye"
                  className="ml-1 pl-1.5 border-l border-white/15 font-mono text-[9px] text-[#EDE9E0]/50 hover:text-[#FFD400] cursor-pointer"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          {/* ─── EXPANDED CONVERSATION & COMPANION DRAWER ─── */}
          {expanded && (
            <aside
              role="dialog"
              aria-label="MUSEO Interactive Explorer Companion"
              className="pointer-events-auto w-[min(366px,calc(100vw-24px))] sm:w-[348px] max-h-[50vh] sm:max-h-[70vh] flex flex-col bg-[#0A0A0A]/97 text-[#EDE9E0] border border-white/25 explorer-panel-enter"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-3 py-2 border-b border-white/15 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 shrink-0 ${
                      voice.isListening
                        ? 'bg-[#FF4D4D]'
                        : state === 'THINKING'
                        ? 'bg-[#EDE9E0]'
                        : 'bg-[#FFD400]'
                    }`}
                  />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] truncate">
                    {tutorName}
                  </span>
                  <span className="font-mono text-[8px] uppercase tracking-[0.14em] px-1.5 py-0.5 bg-[#171717] border border-white/12 text-[#FFD400]">
                    {isPexelbaba ? 'Pip · Pixel' : EXPRESSION_CONFIGS[expression].label}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  {!isPexelbaba && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setShowRigControls((v) => !v);
                      }}
                      title="Animation & expression controls"
                      className={`min-h-[32px] px-2 border font-mono text-[9px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                        showRigControls
                          ? 'bg-[#FFD400] text-[#0A0A0A] border-[#FFD400]'
                          : 'bg-[#171717] text-[#EDE9E0]/70 border-white/15 hover:border-[#FFD400]'
                      }`}
                    >
                      Rig
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleMinimize}
                    aria-label="Minimize Explorer panel"
                    title="Minimize"
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center border border-transparent hover:border-white/25 text-[#EDE9E0]/70 hover:text-[#EDE9E0] font-mono text-sm cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={handleGoodbye}
                    aria-label="Say goodbye and dismiss Explorer"
                    title="Goodbye & leave"
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center border border-transparent hover:border-[#FFD400] text-[#EDE9E0]/70 hover:text-[#FFD400] font-mono text-sm cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              </div>

              {/* Optional Collapsible Rig Controls (All 4 Entrances, 12 Expressions, Goodbye) */}
              {showRigControls && (
                <div className="p-2.5 border-b border-white/15 bg-[#171717]/85 space-y-2 shrink-0">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-[#EDE9E0]/55">
                        Entrances
                      </span>
                      <span className="font-mono text-[8px] uppercase text-[#FFD400]">
                        {state}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {ALL_ENTRANCES.map((ent) => (
                        <button
                          key={ent}
                          type="button"
                          onClick={() => handleReplayEntrance(ent)}
                          className={`min-h-[28px] px-1 border font-mono text-[8px] font-bold uppercase tracking-[0.06em] cursor-pointer transition-colors ${
                            entranceType === ent && state === 'ARRIVING'
                              ? 'bg-[#FFD400] text-[#0A0A0A] border-[#FFD400]'
                              : 'bg-[#0A0A0A] text-[#EDE9E0]/80 border-white/15 hover:border-[#FFD400]'
                          }`}
                        >
                          {ent === 'rope-swing' ? 'Swing' : ent}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block font-mono text-[8px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 mb-1">
                      Actions
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['wave', 'Wave'],
                          ['salute', 'Salute'],
                          ['point', 'Point'],
                          ['clap-cheer', 'Cheer'],
                          ['chin-think', 'Think'],
                          ['shrug', 'Shrug'],
                        ] as const
                      ).map(([gKey, gLabel]) => (
                        <button
                          key={gKey}
                          type="button"
                          onClick={() => {
                            playClick();
                            setState(gKey === 'clap-cheer' ? 'CELEBRATING' : 'REACTING');
                            applyExpression(
                              gKey === 'chin-think'
                                ? 'thinking'
                                : gKey === 'point'
                                ? 'curious'
                                : gKey === 'shrug'
                                ? 'confused'
                                : gKey === 'clap-cheer'
                                ? 'excited'
                                : gKey === 'salute'
                                ? 'encouraging'
                                : 'happy',
                              gKey,
                              true
                            );
                          }}
                          className={`min-h-[26px] px-1 border font-mono text-[8px] uppercase tracking-[0.04em] cursor-pointer transition-colors ${
                            gesture === gKey
                              ? 'bg-[#FFD400] text-[#0A0A0A] border-[#FFD400] font-bold'
                              : 'bg-[#0A0A0A] text-[#EDE9E0]/80 border-white/12 hover:border-[#FFD400]'
                          }`}
                        >
                          {gLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block font-mono text-[8px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 mb-1">
                      Expressions (12)
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {ALL_EXPRESSIONS.map((expr) => (
                        <button
                          key={expr}
                          type="button"
                          onClick={() => {
                            playClick();
                            setState('REACTING');
                            applyExpression(expr, undefined, false);
                          }}
                          className={`min-h-[26px] px-1 border font-mono text-[8px] uppercase tracking-[0.04em] truncate cursor-pointer transition-colors ${
                            expression === expr
                              ? 'bg-[#FFD400] text-[#0A0A0A] border-[#FFD400] font-bold'
                              : 'bg-[#0A0A0A] text-[#EDE9E0]/75 border-white/12 hover:border-[#FFD400]'
                          }`}
                        >
                          {EXPRESSION_CONFIGS[expr].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Context Ribbon */}
              <div className="px-3 py-1.5 bg-[#171717]/60 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#EDE9E0]/60 truncate">
                  {pageContext.activeEntityName ?? pageContext.pageLabel}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    openSearchModal();
                  }}
                  className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#FFD400] hover:underline cursor-pointer shrink-0"
                >
                  Search ↗
                </button>
              </div>

              {/* Conversation Thread */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'visitor' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[92%] px-3 py-2 text-[12px] leading-relaxed font-sans border ${
                        msg.role === 'visitor'
                          ? 'bg-[#171717] border-[#FFD400]/45 text-[#EDE9E0]'
                          : 'bg-[#111113] border-white/15 text-[#EDE9E0]/90'
                      }`}
                    >
                      <p>{msg.text}</p>
                      {(msg.action || (msg.role === 'explorer' && voice.ttsSupported)) && (
                        <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between gap-2">
                          {msg.action ? (
                            <Link
                              href={msg.action.href}
                              onClick={() => playClick()}
                              className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#FFD400] hover:underline truncate"
                            >
                              {msg.action.label} ↗
                            </Link>
                          ) : (
                            <span />
                          )}
                          {msg.role === 'explorer' && voice.ttsSupported && (
                            <button
                              type="button"
                              onClick={() => {
                                if (voice.isSpeaking) voice.stopSpeaking();
                                else voice.speak(msg.text);
                              }}
                              className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#EDE9E0]/60 hover:text-[#FFD400] cursor-pointer shrink-0"
                            >
                              {voice.isSpeaking ? 'Stop' : 'Speak'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {voice.isListening && (
                  <div className="px-3 py-2 bg-[#171717] border-l-2 border-[#FF4D4D] font-mono text-[10px] text-[#EDE9E0]/85">
                    Listening{voice.interimTranscript ? `: "${voice.interimTranscript}"` : '…'}
                  </div>
                )}

                {voice.voiceError && (
                  <div className="px-3 py-1.5 bg-[#171717] border-l-2 border-[#FFD400] font-mono text-[9px] text-[#EDE9E0]/80 flex items-center justify-between">
                    <span>{voice.voiceError}</span>
                    <button
                      type="button"
                      onClick={voice.clearVoiceError}
                      className="text-[#FFD400] ml-2 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}

                <div ref={scrollEndRef} />
              </div>

              {/* Suggested Contextual Questions */}
              {suggested.length > 0 && (
                <div className="px-3 py-1.5 border-t border-white/10 flex gap-1.5 overflow-x-auto shrink-0">
                  {suggested.slice(0, 3).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleSendQuestion(q)}
                      className="px-2 py-1 bg-[#171717] hover:bg-[#FFD400] hover:text-[#0A0A0A] border border-white/15 font-mono text-[9px] text-[#EDE9E0]/80 whitespace-nowrap transition-colors cursor-pointer shrink-0"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {/* Input & Voice Controls */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendQuestion(inputText);
                }}
                className="p-2 border-t border-white/15 bg-[#0A0A0A] flex items-center gap-1.5 shrink-0"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ask about fossils, eras, rooms…"
                  aria-label="Ask the Explorer a question"
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 bg-[#171717] border border-white/20 focus:border-[#FFD400] text-[#EDE9E0] placeholder:text-[#EDE9E0]/40 font-sans text-[12px] outline-none"
                />
                {voice.sttSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      voice.isListening
                        ? voice.stopListening()
                        : voice.startListening()
                    }
                    aria-label={
                      voice.isListening
                        ? 'Stop microphone'
                        : 'Ask with microphone'
                    }
                    title={voice.isListening ? 'Stop recording' : 'Voice input'}
                    className={`min-w-[38px] min-h-[38px] border font-mono text-[9px] font-bold uppercase cursor-pointer transition-colors shrink-0 ${
                      voice.isListening
                        ? 'bg-[#FF4D4D] text-[#0A0A0A] border-[#FF4D4D]'
                        : 'bg-[#171717] text-[#EDE9E0]/80 border-white/20 hover:border-[#FFD400]'
                    }`}
                  >
                    {voice.isListening ? '■' : 'MIC'}
                  </button>
                )}
                {voice.ttsSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      if (voice.isSpeaking) {
                        voice.stopSpeaking();
                      } else {
                        setAutoSpeak((v) => !v);
                      }
                    }}
                    aria-label={autoSpeak ? 'Mute auto speech' : 'Enable auto speech'}
                    title={autoSpeak ? 'Auto-speak ON' : 'Auto-speak OFF'}
                    className={`min-w-[38px] min-h-[38px] border font-mono text-[9px] font-bold uppercase cursor-pointer transition-colors shrink-0 ${
                      autoSpeak || voice.isSpeaking
                        ? 'bg-[#FFD400] text-[#0A0A0A] border-[#FFD400]'
                        : 'bg-[#171717] text-[#EDE9E0]/65 border-white/20 hover:border-[#FFD400]'
                    }`}
                  >
                    {voice.isSpeaking ? '■' : autoSpeak ? 'VOX' : 'MUTE'}
                  </button>
                )}
                <button
                  type="submit"
                  className="min-w-[46px] min-h-[38px] px-2.5 bg-[#FFD400] hover:bg-[#EDE9E0] text-[#0A0A0A] font-mono text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors shrink-0"
                >
                  Ask
                </button>
              </form>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
