'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/stores/useAppStore';
import { entities } from '@/data/entities';
import { isFossil } from '@/types/museum';
import { SearchIcon, CloseIcon } from '@/components/landing/LandingIcons';
import { formatShortAge } from '@/lib/specimenPlates';

export function SearchModal() {
  const { searchModalOpen, closeSearchModal, openEntityModal } = useAppStore();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        useAppStore.getState().toggleSearchModal();
      }
      if (e.key === 'Escape' && searchModalOpen) {
        closeSearchModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchModalOpen, closeSearchModal]);

  if (!searchModalOpen) return null;

  const filtered =
    query.trim() === ''
      ? entities
      : entities.filter((e) => {
          const q = query.toLowerCase();
          const speciesMatch = isFossil(e) ? e.species.toLowerCase().includes(q) : false;
          return (
            e.name.toLowerCase().includes(q) ||
            e.significance.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            e.periodLabel.toLowerCase().includes(q) ||
            speciesMatch
          );
        });

  return (
    <div
      className="fixed inset-0 z-[99999] bg-[#0A0A0A]/94 flex items-start justify-center p-4 sm:p-8 pt-16 sm:pt-24"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSearchModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search museum archive"
        className="w-full max-w-3xl bg-[#0A0A0A] text-[#EDE9E0] border border-white/20 flex flex-col max-h-[80vh]"
      >
        <div className="p-4 sm:p-5 border-b border-white/15 flex items-center gap-3.5">
          <SearchIcon className="w-5 h-5 text-[#FFD400] shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Search fossils, artifacts, eras..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-[#EDE9E0] placeholder:text-[#EDE9E0]/35 font-mono text-sm sm:text-base focus:outline-none"
          />
          <kbd className="hidden sm:inline-block px-2 py-1 border border-white/20 font-mono text-[10px] text-[#EDE9E0]/55 uppercase">
            ESC
          </kbd>
          <button
            type="button"
            onClick={closeSearchModal}
            aria-label="Close search"
            className="w-9 h-9 border border-white/20 text-[#EDE9E0]/75 hover:border-[#FFD400] hover:text-[#FFD400] flex items-center justify-center cursor-pointer transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-white/10 flex-1">
          {filtered.length === 0 ? (
            <div className="py-16 text-center font-mono text-xs uppercase tracking-[0.18em] text-[#EDE9E0]/45">
              No records match “{query}”
            </div>
          ) : (
            filtered.map((entity) => (
              <div
                key={entity.id}
                className="group px-5 py-4 hover:bg-[#171717] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/50 mb-1">
                    <span className={isFossil(entity) ? 'text-[#FFD400]' : 'text-[#EDE9E0]/75'}>
                      {entity.category}
                    </span>
                    <span>·</span>
                    <span>{entity.periodLabel}</span>
                    <span>·</span>
                    <span className="tabular-nums">{formatShortAge(entity.yearsAgo, entity.ageMa)}</span>
                  </div>
                  <h3 className="font-sans text-lg font-extrabold uppercase tracking-[-0.02em] text-[#EDE9E0] group-hover:text-[#FFD400] transition-colors truncate">
                    {entity.name}
                  </h3>
                  <p className="font-sans text-xs text-[#EDE9E0]/55 line-clamp-1 mt-0.5">
                    {entity.significance}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      closeSearchModal();
                      openEntityModal(entity.id);
                    }}
                    className="min-h-[36px] px-3.5 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    Quick 3D
                  </button>
                  <Link
                    href={`/museum/${entity.id}`}
                    onClick={closeSearchModal}
                    className="min-h-[36px] px-3.5 border border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] inline-flex items-center font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors"
                  >
                    Dossier
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
