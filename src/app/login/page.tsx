'use client';

import React, { useEffect, useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLoginStore } from '@/stores/useLoginStore';
import { useLoginAudio } from '@/hooks/useLoginAudio';
import { useAssetPreloader } from '@/hooks/useAssetPreloader';
import InteractiveChronoVitrine from '@/components/login/InteractiveChronoVitrine';
import TicketCard from '@/components/login/TicketCard';
import AuthResult from '@/components/login/AuthResult';
import { VolumeOnIcon, VolumeOffIcon } from '@/components/landing/LandingIcons';
import './login.css';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams?.get('redirectTo') || '/';

  const scene = useLoginStore((s) => s.scene);
  const reducedMotion = useLoginStore((s) => s.reducedMotion);
  const setReducedMotion = useLoginStore((s) => s.setReducedMotion);
  const soundEnabled = useLoginStore((s) => s.soundEnabled);
  const toggleSound = useLoginStore((s) => s.toggleSound);
  const autoFillDemo = useLoginStore((s) => s.autoFillDemo);
  const { playAmbience, dispose } = useLoginAudio();

  useAssetPreloader({ autoStartOnMount: true });

  useEffect(() => {
    if (redirectTo) router.prefetch(redirectTo);
  }, [router, redirectTo]);

  const [audioUnlocked, setAudioUnlocked] = useState(false);

  useEffect(() => {
    useLoginStore.getState().reset();
  }, []);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mql.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [setReducedMotion]);

  const handleUserInteraction = useCallback(() => {
    if (!audioUnlocked) {
      setAudioUnlocked(true);
      playAmbience();
    }
  }, [audioUnlocked, playAmbience]);

  useEffect(() => {
    if (audioUnlocked) return;
    const unlock = () => handleUserInteraction();
    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audioUnlocked, handleUserInteraction]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && scene === 'SUCCESS') router.push(redirectTo);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scene, router, redirectTo]);

  useEffect(() => {
    if (scene === 'SUCCESS') {
      const timer = setTimeout(() => router.push(redirectTo), reducedMotion ? 80 : 260);
      return () => clearTimeout(timer);
    }
  }, [scene, reducedMotion, router, redirectTo]);

  useEffect(() => () => dispose(), [dispose]);

  return (
    <div
      className="login-universe fixed inset-0 z-50 h-screen max-h-screen w-screen overflow-hidden bg-[#0A0A0A] flex flex-col justify-between items-center px-5 py-4 select-none"
      onClick={handleUserInteraction}
    >
      <InteractiveChronoVitrine />
      <AuthResult />

      <header className="relative z-30 flex items-center justify-between w-full max-w-2xl mx-auto gap-3">
        <Link
          href="/museum"
          className="min-h-[40px] px-4 bg-[#0A0A0A]/90 border border-white/20 hover:border-[#FFD400] hover:text-[#FFD400] text-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.18em] inline-flex items-center transition-colors"
        >
          ← Collection
        </Link>

        <div className="hidden sm:flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#EDE9E0]/55">
          <span className="w-1.5 h-1.5 bg-[#FFD400]" />
          <span>Museo Admission · Est. 4.6 Ga</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleSound();
          }}
          aria-label={soundEnabled ? 'Mute sounds' : 'Enable sounds'}
          className={`min-w-[40px] h-[40px] border flex items-center justify-center transition-colors cursor-pointer ${
            soundEnabled
              ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
              : 'border-white/20 bg-[#0A0A0A]/90 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400]'
          }`}
        >
          {soundEnabled ? <VolumeOnIcon className="w-4 h-4" /> : <VolumeOffIcon className="w-4 h-4" />}
        </button>
      </header>

      <main className="relative z-20 flex-1 flex items-center justify-center w-full min-h-0 my-auto">
        <TicketCard />
      </main>

      <footer className="relative z-30 flex items-center justify-center w-full pt-2">
        <button
          type="button"
          onClick={() => autoFillDemo()}
          className="min-h-[38px] px-4 bg-[#0A0A0A]/92 border border-white/20 hover:border-[#FFD400] text-[#EDE9E0]/75 hover:text-[#FFD400] font-mono text-[10px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
        >
          Demo access · yashrajdesai044@gmail.com / museo2025 · Click to fill
        </button>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <div className="bg-[#0A0A0A] text-[#FFD400] fixed inset-0 flex items-center justify-center font-mono text-xs uppercase tracking-[0.2em]">
          Loading portal
        </div>
      }
    >
      <LoginContent />
    </React.Suspense>
  );
}
