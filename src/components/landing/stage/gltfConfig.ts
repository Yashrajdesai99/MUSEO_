'use client';

import { useGLTF } from '@react-three/drei';
import type { GLTFLoader } from 'three-stdlib';
import { recordModelLoadDuration } from './stagePerf';

export const MUSEO_DRACO_DECODER_PATH = '/draco/';

let decoderConfigured = false;
const preloadedUrls = new Set<string>();
const loadStartMap = new Map<string, number>();

/**
 * Central Draco decoder configuration for Drei v10 useGLTF.
 * Passes boolean `true` for useDraco and sets the decoder path once globally.
 */
export function ensureMuseoDracoConfigured(): void {
  if (decoderConfigured) return;
  useGLTF.setDecoderPath(MUSEO_DRACO_DECODER_PATH);
  decoderConfigured = true;
}

/**
 * Shared GLTFLoader extension hook so callers share one centralized hook point.
 * Primary Draco path is configured globally via `useGLTF.setDecoderPath`.
 */
export function extendMuseoGLTFLoader(_loader: GLTFLoader): void {
  // Intentionally central hook point; Drei sets DRACOLoader after calling extendLoader.
}

export function useMuseoGLTF(url: string) {
  ensureMuseoDracoConfigured();
  if (!loadStartMap.has(url) && typeof performance !== 'undefined') {
    loadStartMap.set(url, performance.now());
  }
  const gltf = useGLTF(url, true, true, extendMuseoGLTFLoader);
  const start = loadStartMap.get(url);
  if (start !== undefined && typeof performance !== 'undefined') {
    recordModelLoadDuration(url, performance.now() - start);
    loadStartMap.delete(url);
  }
  return gltf;
}

export function preloadMuseoGLTF(url: string): void {
  if (typeof window === 'undefined' || preloadedUrls.has(url)) return;
  ensureMuseoDracoConfigured();
  preloadedUrls.add(url);
  if (!loadStartMap.has(url) && typeof performance !== 'undefined') {
    loadStartMap.set(url, performance.now());
  }
  useGLTF.preload(url, true, true, extendMuseoGLTFLoader);
}
