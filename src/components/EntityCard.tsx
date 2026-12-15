'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MuseumEntity, isFossil } from '@/types/museum';
import { useAppStore } from '@/stores/useAppStore';
import { useCollectorStore } from '@/stores/useCollectorStore';
import { useGlobalSound } from '@/hooks/useGlobalSound';
import { getSpecimenPlate, formatShortAge } from '@/lib/specimenPlates';
import { ArrowUpRightIcon, CubeIcon } from '@/components/landing/LandingIcons';

interface EntityCardProps {
  entity: MuseumEntity;
  index?: number;
}

export function EntityCard({ entity, index = 0 }: EntityCardProps) {
  const { openEntityModal } = useAppStore();
  const { stamps } = useCollectorStore();
  const { playClick } = useGlobalSound();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const isStamped = mounted && stamps.includes(entity.id);
  const plateSrc = getSpecimenPlate(entity.id);
  const ageLabel = formatShortAge(entity.yearsAgo, entity.ageMa);
  const fossil = isFossil(entity);
  const seq = String(index + 1).padStart(2, '0');

  return (
    <article
      onClick={() => openEntityModal(entity.id)}
      className="group relative flex flex-col bg-[#0E0E0F] text-[#EDE9E0] border border-white/15 hover:border-[#FFD400]/75 transition-colors duration-200 cursor-pointer h-full overflow-hidden"
    >
      {/* Top Plate Header Strip */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/12 font-mono text-[10px] uppercase tracking-[0.18em]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#FFD400] font-bold tabular-nums">{seq}</span>
          <span className="text-white/30">·</span>
          <span className={fossil ? 'text-[#EDE9E0]/75' : 'text-[#EDE9E0]/55'}>
            {fossil ? 'Fossil' : 'Artifact'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isStamped && (
            <span className="bg-[#FFD400] text-[#0A0A0A] px-1.5 py-0.5 text-[9px] font-bold tracking-[0.14em]">
              Stamped
            </span>
          )}
          <span className="text-[#EDE9E0]/55 tabular-nums">{ageLabel}</span>
        </div>
      </div>

      {/* Archival Photography Plate OR Minimalist Typographic Placard */}
      <div className="relative aspect-[16/10] w-full bg-[#141416] overflow-hidden border-b border-white/10">
        {plateSrc ? (
          <>
            <Image
              src={plateSrc}
              alt={`${entity.name} archival museum plate`}
              fill
              unoptimized
              loading="lazy"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/55 via-transparent to-transparent"
            />
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col justify-between p-4 bg-[#0D0D0F] paper-frame-dark overflow-hidden">
            {/* Subtle architectural registration grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #EDE9E0 1px, transparent 1px), linear-gradient(to bottom, #EDE9E0 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-[#FFD400]/65"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b border-r border-[#C4A254]/45"
            />
            <div className="relative flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-[#EDE9E0]/55 pl-2">
              <span className="truncate">{entity.category}</span>
              <span className="text-[#FFD400] tabular-nums shrink-0 font-bold">{ageLabel}</span>
            </div>
            <div className="relative flex items-baseline justify-between gap-3">
              <span className="font-sans text-[3.25rem] font-extrabold tracking-[-0.06em] text-[#EDE9E0]/[0.1] group-hover:text-[#FFD400]/[0.2] transition-colors leading-none select-none tabular-nums">
                {seq}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#EDE9E0]/55 border border-[#C4A254]/35 px-2 py-0.5 bg-[#0A0A0A]/85 truncate max-w-[160px]">
                {entity.material || 'Interactive 3D Scan'}
              </span>
            </div>
            <div className="relative space-y-1.5 pr-2">
              {/* Logarithmic Deep-Time Horizon Bar (4.54 Ga -> Present) */}
              <div className="w-full h-[2px] bg-white/12 relative">
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-[#FFD400]"
                  style={{
                    left: `${Math.min(
                      96,
                      Math.max(
                        2,
                        Math.round(
                          (1 -
                            (Math.log10(Math.max(1000, Math.min(4_540_000_000, entity.yearsAgo))) - 3) /
                              (Math.log10(4_540_000_000) - 3)) *
                            100
                        )
                      )
                    )}%`,
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#EDE9E0]/50">
                <span className="truncate">{entity.periodLabel}</span>
                <span className="text-[#EDE9E0]/35 shrink-0">3D Folio</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Specimen Copy & Provenance */}
      <div className="flex flex-col flex-1 justify-between p-4 sm:p-5 gap-5">
        <div>
          <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/45 mb-1.5 truncate">
            {entity.periodLabel}
          </span>
          <h3 className="font-sans text-lg font-extrabold uppercase tracking-[-0.025em] leading-[1.1] text-[#EDE9E0] group-hover:text-[#FFD400] transition-colors line-clamp-1 mb-2">
            {entity.name}
          </h3>
          <p className="font-sans text-xs text-[#EDE9E0]/62 leading-relaxed line-clamp-2">
            {entity.hook || entity.significance}
          </p>
        </div>

        <div>
          <p className="font-mono text-[10px] text-[#EDE9E0]/45 truncate mb-3.5">
            {entity.currentLocation}
          </p>

          <div className="pt-3 border-t border-white/12 flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openEntityModal(entity.id);
              }}
              className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              <CubeIcon className="w-3.5 h-3.5" />
              <span>3D View</span>
            </button>

            <Link
              href={`/museum/${entity.id}`}
              onClick={(e) => {
                e.stopPropagation();
                playClick();
              }}
              className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 border border-white/20 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors"
            >
              <span>Dossier</span>
              <ArrowUpRightIcon className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default EntityCard;
