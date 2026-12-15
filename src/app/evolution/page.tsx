'use client';

import React, { useEffect, useState, useTransition, useCallback, useRef } from 'react';
import { useEvolutionStore } from '@/stores/useEvolutionStore';
import { useAppStore } from '@/stores/useAppStore';
import { useGlobalSound } from '@/hooks/useGlobalSound';
import { PlanetaryCanvas } from '@/components/canvas/PlanetaryCanvas';
import { sliderToMa, getStageForMa, formatMa } from '@/lib/time';
import { ArrowUpRightIcon, VolumeOnIcon, VolumeOffIcon, CloseIcon } from '@/components/landing/LandingIcons';

export interface GeologicalDivision {
  id: string;
  name: string;
  epochIndex: number;
  sliderPos: number;
  range: string;
  color: string;
  accent: string;
  summary: string;
}

export const GEOLOGICAL_DIVISIONS: GeologicalDivision[] = [
  {
    id: 'hadean',
    name: 'Hadean',
    epochIndex: 0,
    sliderPos: 0.0,
    range: '4.54 – 4.00 Ga',
    color: '#B3261E',
    accent: '#E06D48',
    summary: 'Planetary accretion, incandescent magma ocean & lunar genesis via Theia collision.',
  },
  {
    id: 'archean',
    name: 'Archean',
    epochIndex: 1,
    sliderPos: 0.2,
    range: '4.00 – 2.50 Ga',
    color: '#1F6F8B',
    accent: '#4795A5',
    summary: 'Cooling crust, acidic iron seas & hydrothermal vent origins of earliest cellular life.',
  },
  {
    id: 'proterozoic',
    name: 'Proterozoic',
    epochIndex: 2,
    sliderPos: 0.4,
    range: '2.50 Ga – 541 Ma',
    color: '#5C7A87',
    accent: '#82A3B0',
    summary: 'Great Oxidation Event transforms atmosphere; Snowball Earth glaciations yield multicellular life.',
  },
  {
    id: 'paleozoic',
    name: 'Paleozoic',
    epochIndex: 3,
    sliderPos: 0.6,
    range: '541 – 252 Ma',
    color: '#4C9A5B',
    accent: '#6EBA7D',
    summary: 'Cambrian Explosion fills the seas; arthropods, fish and early amphibians colonize land.',
  },
  {
    id: 'mesozoic',
    name: 'Mesozoic',
    epochIndex: 4,
    sliderPos: 0.8,
    range: '252 – 66 Ma',
    color: '#E0701A',
    accent: '#DFA35C',
    summary: 'Supercontinent Pangaea, warm greenhouse climate, giant conifers and apex dinosaur radiation.',
  },
  {
    id: 'cenozoic',
    name: 'Cenozoic',
    epochIndex: 5,
    sliderPos: 1.0,
    range: '66 Ma – Present',
    color: '#4F86F7',
    accent: '#7CA3F9',
    summary: 'Rapid mammalian radiation, cyclic ice age glaciations and the dawn of human civilization.',
  },
];

export default function EvolutionPage() {
  const epochProgress = useEvolutionStore((s) => s.epochProgress);
  const telemetry = useEvolutionStore((s) => s.telemetry);
  const isPlaying = useEvolutionStore((s) => s.isPlaying);
  const ambientAudioEnabled = useEvolutionStore((s) => s.ambientAudioEnabled);

  const setEpochProgress = useEvolutionStore((s) => s.setEpochProgress);
  const jumpToEpoch = useEvolutionStore((s) => s.jumpToEpoch);
  const togglePlay = useEvolutionStore((s) => s.togglePlay);
  const toggleAmbientAudio = useEvolutionStore((s) => s.toggleAmbientAudio);

  const { openEntityModal } = useAppStore();
  const {
    playClick,
    playLaser,
    playWarp,
    playEpochShift,
    playSwipe,
    playToggle,
    playDrawerOpen,
    playDrawerClose,
    startAmbient,
    setAmbientEpoch,
    stopAmbient,
  } = useGlobalSound();

  const [showDrawer, setShowDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [, startTransition] = useTransition();
  const lastScrubSoundTime = useRef(0);
  const prevEpochIndexRef = useRef<number | null>(null);

  const currentSliderPos = Math.max(0, Math.min(1, epochProgress / 5));
  const currentMa = sliderToMa(currentSliderPos);
  const activeStage = getStageForMa(currentMa);
  const activeDivisionIndex = Math.min(5, Math.floor(epochProgress + 0.02));
  const activeDivision = GEOLOGICAL_DIVISIONS[activeDivisionIndex] || GEOLOGICAL_DIVISIONS[0];

  const toggleFullscreen = useCallback(() => {
    playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, [playClick]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (prevEpochIndexRef.current === null) {
      prevEpochIndexRef.current = activeDivisionIndex;
      return;
    }
    if (activeDivisionIndex !== prevEpochIndexRef.current) {
      prevEpochIndexRef.current = activeDivisionIndex;
      playEpochShift();
    }
  }, [activeDivisionIndex, playEpochShift]);

  useEffect(() => {
    if (ambientAudioEnabled) {
      startAmbient(activeStage.ambientSound);
      setAmbientEpoch(activeStage.ambientSound);
    } else {
      stopAmbient();
    }
  }, [activeStage.ambientSound, ambientAudioEnabled, startAmbient, setAmbientEpoch, stopAmbient]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        playClick();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        playClick();
        setEpochProgress(Math.min(5, epochProgress + 0.2));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        playClick();
        setEpochProgress(Math.max(0, epochProgress - 0.2));
      } else if (e.key === 'm' || e.key === 'M') {
        playClick();
        toggleAmbientAudio();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        setShowDrawer(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [epochProgress, playClick, togglePlay, setEpochProgress, toggleAmbientAudio, toggleFullscreen]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0A0A0A] text-[#EDE9E0] flex flex-col select-none">
      {/* Full-Bleed 3D Earth Canvas */}
      <div className="absolute inset-0 z-0">
        <PlanetaryCanvas />
      </div>

      {/* Sharp 0px Top Telemetry Bar */}
      <header className="relative z-10 px-5 sm:px-8 lg:px-12 pt-22 sm:pt-24 flex flex-col sm:flex-row sm:items-start justify-between gap-4 pointer-events-none">
        <div className="pointer-events-auto max-w-sm bg-[#0A0A0A]/90 border border-white/15 p-4">
          <div className="flex items-center justify-between gap-3 pb-2.5 mb-2.5 border-b border-white/12">
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/60">
              <span className="w-2 h-2" style={{ backgroundColor: activeDivision.color }} />
              <span>Earth Evolution · 4.54 Ga</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-[#FFD400] tabular-nums">
              {formatMa(currentMa)}
            </span>
          </div>

          <h1 className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.035em] leading-none text-[#EDE9E0] mb-1.5">
            {activeDivision.name}
          </h1>
          <p className="font-sans text-xs text-[#EDE9E0]/65 leading-relaxed line-clamp-2 mb-3">
            {activeDivision.summary}
          </p>

          <dl className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/10 font-mono text-[10px] tabular-nums">
            <div>
              <dt className="text-[#EDE9E0]/40 uppercase">Range</dt>
              <dd className="text-[#EDE9E0] font-bold">{activeDivision.range.split(' ')[0]}</dd>
            </div>
            <div>
              <dt className="text-[#EDE9E0]/40 uppercase">Temp</dt>
              <dd className="text-[#EDE9E0] font-bold">{telemetry.surfaceTemp}</dd>
            </div>
            <div>
              <dt className="text-[#EDE9E0]/40 uppercase">O₂</dt>
              <dd className="text-[#FFD400] font-bold">{telemetry.o2Percent}</dd>
            </div>
          </dl>
        </div>

        {/* Minimal 0px Action Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="min-h-[40px] px-3.5 bg-[#0A0A0A]/90 border border-white/20 hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
          >
            {isFullscreen ? 'Exit' : 'Fullscreen'}
          </button>

          <button
            type="button"
            onClick={() => {
              playToggle(!ambientAudioEnabled);
              toggleAmbientAudio();
            }}
            data-sound="none"
            aria-label={ambientAudioEnabled ? 'Mute epoch audio' : 'Enable epoch audio'}
            className={`min-w-[40px] h-[40px] flex items-center justify-center border transition-colors cursor-pointer ${
              ambientAudioEnabled
                ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                : 'border-white/20 bg-[#0A0A0A]/90 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400]'
            }`}
          >
            {ambientAudioEnabled ? <VolumeOnIcon className="w-4 h-4" /> : <VolumeOffIcon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!showDrawer) playDrawerOpen();
              else playDrawerClose();
              setShowDrawer((v) => !v);
            }}
            data-sound="none"
            className="min-h-[40px] px-4 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Specimens</span>
            <ArrowUpRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 pointer-events-none" />

      {/* Sharp 0px Chronological Scrubber Console */}
      <footer className="relative z-10 px-5 sm:px-8 lg:px-12 pb-6 pointer-events-none">
        <div className="pointer-events-auto mx-auto max-w-5xl bg-[#0A0A0A]/92 border border-white/15 px-4 py-3 flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              playToggle(!isPlaying);
              togglePlay();
            }}
            data-sound="none"
            className={`min-h-[38px] px-5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] border transition-colors cursor-pointer shrink-0 ${
              isPlaying
                ? 'border-[#FFD400] bg-[#0A0A0A] text-[#FFD400]'
                : 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0]'
            }`}
          >
            {isPlaying ? 'Pause' : 'Run'}
          </button>

          <div className="relative flex-1 h-8 flex items-center">
            <div className="relative w-full h-1.5 flex bg-white/10">
              {GEOLOGICAL_DIVISIONS.map((div, i) => {
                const isActive = activeDivisionIndex === i;
                return (
                  <div
                    key={div.id}
                    onClick={() => jumpToEpoch(i)}
                    style={{
                      backgroundColor: div.color,
                      opacity: isActive ? 1 : 0.35,
                    }}
                    className="flex-1 h-full transition-opacity cursor-pointer hover:opacity-100 border-r border-[#0A0A0A] last:border-r-0"
                    title={`${div.name} (${div.range})`}
                  />
                );
              })}
            </div>

            <input
              type="range"
              min="0"
              max="5"
              step="0.01"
              value={epochProgress}
              aria-label="Geological time slider"
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                const now = performance.now();
                if (now - lastScrubSoundTime.current > 75) {
                  lastScrubSoundTime.current = now;
                  playSwipe();
                }
                startTransition(() => setEpochProgress(val));
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />

            <div
              className="absolute top-1/2 pointer-events-none z-10 w-3 h-5 bg-[#FFD400] border border-[#0A0A0A]"
              style={{
                left: `${currentSliderPos * 100}%`,
                transform: 'translate(-50%, -50%)',
              }}
            />
          </div>
        </div>

        <div className="mx-auto max-w-5xl grid grid-cols-6 pt-2 text-center pointer-events-none">
          {GEOLOGICAL_DIVISIONS.map((div, i) => {
            const isActive = activeDivisionIndex === i;
            return (
              <button
                key={div.id}
                type="button"
                onClick={() => {
                  playWarp();
                  jumpToEpoch(i);
                }}
                className={`font-mono text-[10px] uppercase tracking-[0.14em] truncate transition-colors pointer-events-auto cursor-pointer ${
                  isActive ? 'text-[#FFD400] font-bold' : 'text-[#EDE9E0]/45 hover:text-[#EDE9E0]'
                }`}
              >
                {div.name}
              </button>
            );
          })}
        </div>
      </footer>

      {/* Sharp 0px Specimen Archive Drawer */}
      {showDrawer && (
        <aside className="fixed top-16 md:top-[72px] bottom-0 right-0 z-50 w-full sm:w-[400px] bg-[#0A0A0A] border-l border-white/15 p-6 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/15">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#EDE9E0]/75">
                <span className="w-2 h-2" style={{ backgroundColor: activeDivision.color }} />
                <span>{activeDivision.name} Archive</span>
              </div>
              <button
                type="button"
                onClick={() => setShowDrawer(false)}
                aria-label="Close archive drawer"
                className="w-9 h-9 border border-white/20 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400] flex items-center justify-center cursor-pointer transition-colors"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <h2 className="font-sans text-2xl font-extrabold uppercase tracking-[-0.03em] text-[#EDE9E0] mb-1">
              {telemetry.epochTitle.split('—')[0]?.trim() || telemetry.epochTitle}
            </h2>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#FFD400] mb-4">
              {telemetry.tagline}
            </p>
            <p className="font-sans text-xs text-[#EDE9E0]/68 leading-relaxed mb-6">
              {telemetry.description}
            </p>

            <dl className="grid grid-cols-2 gap-4 py-4 border-y border-white/12 mb-6 font-mono text-[11px]">
              <div>
                <dt className="text-[#EDE9E0]/45 uppercase text-[9px] tracking-[0.16em] mb-0.5">Surface Temp</dt>
                <dd className="text-[#EDE9E0] font-bold">{telemetry.surfaceTemp}</dd>
              </div>
              <div>
                <dt className="text-[#EDE9E0]/45 uppercase text-[9px] tracking-[0.16em] mb-0.5">Oxygen (O₂)</dt>
                <dd className="text-[#FFD400] font-bold">{telemetry.o2Percent}</dd>
              </div>
              <div>
                <dt className="text-[#EDE9E0]/45 uppercase text-[9px] tracking-[0.16em] mb-0.5">CO₂ Level</dt>
                <dd className="text-[#EDE9E0] font-bold">{telemetry.co2Ppm}</dd>
              </div>
              <div>
                <dt className="text-[#EDE9E0]/45 uppercase text-[9px] tracking-[0.16em] mb-0.5">Continents</dt>
                <dd className="text-[#EDE9E0]/80 truncate">{telemetry.continents}</dd>
              </div>
            </dl>

            {telemetry.linkedSpecimens && telemetry.linkedSpecimens.length > 0 && (
              <div className="mb-6">
                <span className="block font-mono text-[10px] text-[#EDE9E0]/50 uppercase tracking-[0.18em] mb-3">
                  Linked Specimens
                </span>
                <div className="flex flex-col divide-y divide-white/12 border-y border-white/12">
                  {telemetry.linkedSpecimens.map((spec) => (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => {
                        playLaser();
                        openEntityModal(spec.id);
                      }}
                      className="py-3.5 text-left flex items-center justify-between font-mono text-xs text-[#EDE9E0] hover:text-[#FFD400] transition-colors cursor-pointer"
                    >
                      <span>{spec.name}</span>
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#FFD400]">3D ↗</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowDrawer(false)}
            className="w-full min-h-[46px] border border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[11px] font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer mt-4"
          >
            Return to Globe
          </button>
        </aside>
      )}
    </div>
  );
}
