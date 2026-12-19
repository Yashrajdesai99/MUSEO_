'use client';

import React, { useCallback, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { OrreryModel } from './OrreryModel';
import {
  ORRERY_CENTER_OFFSET_Y,
  ORRERY_WORLD_MIN_Y,
  type OrreryPlanetId,
} from './orreryData';
import { stageStateRef, useStageStore } from './stageStore';

const FLOOR_POOL_Y = -0.76;
const FOOT_LOCAL_Y = ORRERY_WORLD_MIN_Y - 0.01 + ORRERY_CENTER_OFFSET_Y;

/**
 * Landing-page persistent-stage chapter wrapper for the animated Solar System Orrery.
 * Grounds the brass tripod legs flush onto MuseumStageRig's obsidian floor light pool
 * and solves safe responsive scale from the live aperture aspect ratio.
 */
export function OrreryStageChapter() {
  const { size } = useThree();
  const playing = useStageStore((s) => s.orreryPlaying);
  const speed = useStageStore((s) => s.orrerySpeed);
  const selectedPlanet = useStageStore((s) => s.orrerySelectedPlanet);
  const motionEnabled = useStageStore((s) => s.stageMotionEnabled);
  const setOrreryModelReady = useStageStore((s) => s.setOrreryModelReady);

  const slotEl = stageStateRef.slotElements.orrery;
  const r = slotEl?.getBoundingClientRect();
  const slotW = r && r.width > 1 ? r.width : size.width;
  const slotH = r && r.height > 1 ? r.height : size.height;
  const aspect = slotW / Math.max(1, slotH);

  // Perspective-aware scale so all 3 tripod legs & Uranus stay framed across desktop/tablet/mobile
  const scale = size.width < 1024
    ? Math.min(1.02, Math.max(0.76, aspect * 0.78))
    : Math.min(1.06, Math.max(0.84, aspect * 0.92));

  // Seat tripod feet cleanly onto the gallery floor pool at y = FLOOR_POOL_Y
  const posY = FLOOR_POOL_Y - FOOT_LOCAL_Y * scale;

  useEffect(() => {
    stageStateRef.orbitPivot = [0, posY + 0.14 * scale, 0];
  }, [posY, scale]);

  const handleReady = useCallback(() => {
    setOrreryModelReady(true);
  }, [setOrreryModelReady]);

  const handleBounds = useCallback(
    (bounds: { bottomY: number; radius: number }) => {
      stageStateRef.fittedBounds = {
        chapter: 'orrery',
        centerX: 0,
        centerY: posY,
        bottomY: bounds.bottomY,
        width: bounds.radius * 2,
      };
    },
    [posY]
  );

  const getDelta = useCallback(() => stageStateRef.timeDt, []);

  return (
    <OrreryModel
      playing={playing}
      speed={speed}
      selectedPlanetId={(selectedPlanet || null) as OrreryPlanetId | null}
      motionEnabled={motionEnabled}
      scale={scale}
      position={[0, posY, 0]}
      autoDrift={false}
      getDelta={getDelta}
      onReady={handleReady}
      onBoundsChange={handleBounds}
    />
  );
}
