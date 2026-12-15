'use client';

import type * as THREE from 'three';

export interface StagePerfSnapshot {
  fps: number;
  frameTimeMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  activeChapter: string;
  stageVisible: boolean;
  stageInteractive: boolean;
  stageMotionEnabled: boolean;
  webglHealthy: boolean;
  gpuTimerSupported: boolean;
  contextLostCount: number;
  contextRestoredCount: number;
  modelLoadMs: Record<string, number>;
  updatedAt: number;
}

declare global {
  interface Window {
    __MUSEO_STAGE_PERF__?: StagePerfSnapshot;
  }
}

const modelLoadTimes: Record<string, number> = {};

const state = {
  accumMs: 0,
  frames: 0,
  fps: 0,
  frameTimeMs: 0,
  lastPublishAt: 0,
  gpuTimerSupported: false,
  gpuExtChecked: false,
  contextLostCount: 0,
  contextRestoredCount: 0,
};

export function recordWebglContextEvent(type: 'lost' | 'restored'): void {
  if (type === 'lost') state.contextLostCount += 1;
  else state.contextRestoredCount += 1;
  if (typeof window !== 'undefined' && window.__MUSEO_STAGE_PERF__) {
    window.__MUSEO_STAGE_PERF__ = {
      ...window.__MUSEO_STAGE_PERF__,
      contextLostCount: state.contextLostCount,
      contextRestoredCount: state.contextRestoredCount,
      webglHealthy: type === 'restored',
      updatedAt: Math.round(performance.now()),
    };
  }
}

export function publishPausedStagePerf(reason: 'none' | 'hidden' | 'lost'): void {
  if (typeof window === 'undefined') return;
  const prev = window.__MUSEO_STAGE_PERF__;
  window.__MUSEO_STAGE_PERF__ = {
    fps: 0,
    frameTimeMs: 0,
    drawCalls: prev?.drawCalls ?? 0,
    triangles: prev?.triangles ?? 0,
    geometries: prev?.geometries ?? 0,
    textures: prev?.textures ?? 0,
    activeChapter: reason === 'none' ? 'none' : prev?.activeChapter ?? 'none',
    stageVisible: false,
    stageInteractive: false,
    stageMotionEnabled: prev?.stageMotionEnabled ?? true,
    webglHealthy: reason !== 'lost',
    gpuTimerSupported: state.gpuTimerSupported,
    contextLostCount: state.contextLostCount,
    contextRestoredCount: state.contextRestoredCount,
    modelLoadMs: { ...modelLoadTimes },
    updatedAt: Math.round(performance.now()),
  };
}

export function recordModelLoadDuration(url: string, durationMs: number): void {
  if (!Number.isFinite(durationMs) || durationMs < 0) return;
  if (modelLoadTimes[url] === undefined) {
    modelLoadTimes[url] = Math.round(durationMs * 10) / 10;
  }
}

export function sampleStagePerf(
  gl: THREE.WebGLRenderer,
  dtSeconds: number,
  meta: {
    activeChapter: string;
    stageVisible: boolean;
    stageInteractive: boolean;
    stageMotionEnabled: boolean;
    webglHealthy: boolean;
  }
): StagePerfSnapshot | null {
  if (typeof window === 'undefined') return null;

  if (!state.gpuExtChecked) {
    try {
      const ctx = gl.getContext();
      state.gpuTimerSupported = Boolean(
        ctx &&
          (ctx.getExtension('EXT_disjoint_timer_query_webgl2') ||
            ctx.getExtension('EXT_disjoint_timer_query'))
      );
    } catch {
      state.gpuTimerSupported = false;
    }
    state.gpuExtChecked = true;
  }

  const dtMs = Math.max(0, dtSeconds * 1000);
  state.accumMs += dtMs;
  state.frames += 1;

  const now = performance.now();
  if (now - state.lastPublishAt < 450) return null;

  const avgFrameMs = state.frames > 0 ? state.accumMs / state.frames : dtMs;
  state.frameTimeMs = Math.round(avgFrameMs * 100) / 100;
  state.fps = avgFrameMs > 0 ? Math.round((1000 / avgFrameMs) * 10) / 10 : 0;
  state.accumMs = 0;
  state.frames = 0;
  state.lastPublishAt = now;

  const snapshot: StagePerfSnapshot = {
    fps: state.fps,
    frameTimeMs: state.frameTimeMs,
    drawCalls: gl.info.render.calls,
    triangles: gl.info.render.triangles,
    geometries: gl.info.memory.geometries,
    textures: gl.info.memory.textures,
    activeChapter: meta.activeChapter,
    stageVisible: meta.stageVisible,
    stageInteractive: meta.stageInteractive,
    stageMotionEnabled: meta.stageMotionEnabled,
    webglHealthy: meta.webglHealthy,
    gpuTimerSupported: state.gpuTimerSupported,
    contextLostCount: state.contextLostCount,
    contextRestoredCount: state.contextRestoredCount,
    modelLoadMs: { ...modelLoadTimes },
    updatedAt: Math.round(now),
  };

  window.__MUSEO_STAGE_PERF__ = snapshot;
  return snapshot;
}
