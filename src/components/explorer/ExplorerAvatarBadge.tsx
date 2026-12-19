'use client';

import React, { useEffect, useRef, useState } from 'react';

const PORTRAIT_URL = '/images/explorer-portrait.png';

/**
 * Compact studio portrait badge for the minimized Explorer launcher & TicketCard.
 * Displays the real Blender 5.2 EEVEE portrait of the rebuilt 3D Explorer hero,
 * with zero WebGL overhead and a silent procedural canvas fallback.
 */
export function ExplorerAvatarBadge({ className = '' }: { className?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!imgFailed) return;
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(40 * dpr);
    c.height = Math.round(40 * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, 40, 40);

    // Subtle warm radial studio glow behind bust
    const bg = ctx.createRadialGradient(20, 18, 2, 20, 20, 20);
    bg.addColorStop(0, '#2B2418');
    bg.addColorStop(1, '#12110E');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 40, 40);

    // Safari coat shoulders & collar lapels
    ctx.fillStyle = '#D2BD8E';
    ctx.beginPath();
    ctx.moveTo(6, 40);
    ctx.quadraticCurveTo(9, 29, 20, 29);
    ctx.quadraticCurveTo(31, 29, 34, 40);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F3ECE0';
    ctx.beginPath();
    ctx.moveTo(16, 29);
    ctx.lineTo(24, 29);
    ctx.lineTo(20, 38);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4E2A14';
    ctx.beginPath();
    ctx.moveTo(15, 29);
    ctx.lineTo(19, 37);
    ctx.lineTo(13, 35);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(25, 29);
    ctx.lineTo(21, 37);
    ctx.lineTo(27, 35);
    ctx.closePath();
    ctx.fill();

    // Neck & head
    ctx.fillStyle = '#DF9F74';
    ctx.fillRect(17.5, 25, 5, 6);

    const headG = ctx.createRadialGradient(18, 17, 2, 20, 19, 10);
    headG.addColorStop(0, '#F0B68A');
    headG.addColorStop(1, '#D68E62');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.ellipse(20, 19.5, 8.2, 7.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chestnut swept bangs
    ctx.fillStyle = '#5E3016';
    ctx.beginPath();
    ctx.moveTo(11.8, 17.5);
    ctx.quadraticCurveTo(14, 11.5, 20, 11.5);
    ctx.quadraticCurveTo(26, 11.5, 28.2, 17.5);
    ctx.quadraticCurveTo(23.5, 14.2, 18.5, 15.2);
    ctx.quadraticCurveTo(15, 14.5, 11.8, 17.5);
    ctx.closePath();
    ctx.fill();

    // Hazel eyes + twin catchlights
    for (const ex of [16.8, 23.2]) {
      ctx.fillStyle = '#FAF7EF';
      ctx.beginPath();
      ctx.ellipse(ex, 19.2, 2.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8E4B1A';
      ctx.beginPath();
      ctx.arc(ex, 19.3, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0D0603';
      ctx.beginPath();
      ctx.arc(ex, 19.3, 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.5, 18.7, 0.55, 0, Math.PI * 2);
      ctx.fill();

      // Bronze round wire frame
      ctx.strokeStyle = '#633F21';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(ex, 19.2, 2.85, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#633F21';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(19.6, 19.1);
    ctx.quadraticCurveTo(20, 18.5, 20.4, 19.1);
    ctx.stroke();

    // Warm smile
    ctx.strokeStyle = '#8F4230';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(20, 21.8, 2.4, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Safari explorer hat + dark band
    ctx.fillStyle = '#E0CE9F';
    ctx.beginPath();
    ctx.moveTo(9, 13.4);
    ctx.quadraticCurveTo(14.5, 4.5, 20, 4.8);
    ctx.quadraticCurveTo(25.5, 4.5, 31, 13.4);
    ctx.quadraticCurveTo(20, 11.2, 9, 13.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4E2A14';
    ctx.beginPath();
    ctx.moveTo(12.2, 11.8);
    ctx.quadraticCurveTo(20, 10.2, 27.8, 11.8);
    ctx.lineTo(28.3, 13.2);
    ctx.quadraticCurveTo(20, 11.5, 11.7, 13.2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#D2BD8E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(6.5, 13.8);
    ctx.quadraticCurveTo(20, 11.4, 33.5, 13.8);
    ctx.stroke();
  }, [imgFailed]);

  if (!imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={PORTRAIT_URL}
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`block object-cover object-top select-none ${className}`}
      />
    );
  }

  return <canvas ref={ref} aria-hidden="true" className={`block ${className}`} />;
}
