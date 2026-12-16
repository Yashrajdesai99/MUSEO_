'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export interface UseExplorerVoiceOptions {
  onTranscriptFinal: (text: string) => void;
  onSpeakStart?: () => void;
  onWordBoundary?: () => void;
  onSpeakEnd?: () => void;
}

/**
 * Browser Web Speech API integration for the Explorer Companion:
 * - Natural TTS playback with word-boundary lip-sync pulses, stop & replay.
 * - Optional STT microphone input with live interim transcript & clear status.
 * - Graceful fallbacks when unsupported in the visitor's browser.
 */
export function useExplorerVoice(opts: UseExplorerVoiceOptions) {
  const [ttsSupported, setTtsSupported] = useState(false);
  const [sttSupported, setSttSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [lastSpokenText, setLastSpokenText] = useState<string | null>(null);

  const optsRef = useRef(opts);
  optsRef.current = opts;
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const w = window as SpeechWindow;
    setTtsSupported('speechSynthesis' in window);
    setSttSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    optsRef.current.onSpeakEnd?.();
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const clean = text.trim();
    if (!clean) return;

    setVoiceError(null);
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.02;
    utterance.pitch = 1.06;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          /google|natural|samantha|daniel|aria|george/i.test(v.name)
      ) ?? voices.find((v) => v.lang.startsWith('en'));
    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setLastSpokenText(clean);
      optsRef.current.onSpeakStart?.();
    };
    utterance.onboundary = () => {
      optsRef.current.onWordBoundary?.();
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      optsRef.current.onSpeakEnd?.();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      optsRef.current.onSpeakEnd?.();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
      setVoiceError('Speech playback could not start.');
    }
  }, []);

  const replayLast = useCallback(() => {
    if (lastSpokenText) {
      speak(lastSpokenText);
    }
  }, [lastSpokenText, speak]);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped errors
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    const w = window as SpeechWindow;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }

    stopSpeaking();
    setVoiceError(null);
    setInterimTranscript('');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort cleanup
      }
    }

    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = true;

    rec.onstart = () => {
      setIsListening(true);
    };

    rec.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (!res?.[0]) continue;
        const chunk = res[0].transcript;
        if (res.isFinal) {
          finalText += chunk;
        } else {
          interim += chunk;
        }
      }
      setInterimTranscript(interim.trim());
      if (finalText.trim()) {
        setInterimTranscript('');
        setIsListening(false);
        optsRef.current.onTranscriptFinal(finalText.trim());
      }
    };

    rec.onerror = (e) => {
      setIsListening(false);
      setInterimTranscript('');
      if (e.error && e.error !== 'no-speech' && e.error !== 'aborted') {
        setVoiceError('Microphone access denied or unavailable.');
      }
    };

    rec.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceError('Could not start microphone.');
    }
  }, [stopSpeaking]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  return {
    ttsSupported,
    sttSupported,
    isSpeaking,
    isListening,
    interimTranscript,
    voiceError,
    lastSpokenText,
    speak,
    stopSpeaking,
    replayLast,
    startListening,
    stopListening,
    clearVoiceError: () => setVoiceError(null),
  };
}
