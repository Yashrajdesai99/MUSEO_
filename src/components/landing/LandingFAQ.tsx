'use client';

import React, { useState } from 'react';
import { animate } from 'animejs';
import { soundEngine } from '@/hooks/useGlobalSound';
import { MUSEO_SPRING_CLICK } from './useAnimeScope';
import { PlusIcon } from './LandingIcons';

interface FAQItem {
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    question: 'Do I need an account or ticket to browse?',
    answer:
      'No. Every specimen page, the Earth evolution globe, the Grand Hall, and the side-by-side comparison lab open directly in your browser without signing in.',
  },
  {
    question: 'Is Museo free to use?',
    answer:
      'Yes. All 44 cataloged specimen records and interactive 3D views are free for public learning and classroom use.',
  },
  {
    question: 'Does it run smoothly on phones and laptops?',
    answer:
      'Yes. Only the active hero specimen allocates a WebGL context, offscreen loops pause automatically, and ambient audio stays silent until you enable it.',
  },
  {
    question: 'Where do the specimen records come from?',
    answer:
      'Entries cite published museum collections and geological references, including the Field Museum, the Smithsonian National Museum of Natural History, the Natural History Museum in London, and the Western Australian Museum.',
  },
  {
    question: 'Can teachers use this in a classroom?',
    answer:
      'Yes. Every specimen links to its era, dimensions, discovery site, and source citation, so students can inspect fossils side by side directly from any standard browser.',
  },
];

export function LandingFAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      aria-label="Frequently asked questions"
      className="w-full overflow-x-clip bg-[#EDE9E0] text-[#0A0A0A] px-5 sm:px-8 lg:px-12 py-20 sm:py-28"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        <div className="lg:col-span-4">
          <h2 className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.94] text-[#0A0A0A] mb-4">
            Common questions
          </h2>
          <p className="text-sm sm:text-base text-[#0A0A0A]/68 leading-relaxed max-w-[30ch]">
            Straight answers about access, device support, and archival provenance.
          </p>
        </div>

        <div className="lg:col-span-8 border-t border-[#0A0A0A]/20 divide-y divide-[#0A0A0A]/20">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={(e) => {
                    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                      animate(e.currentTarget, { scale: [0.992, 1], ease: MUSEO_SPRING_CLICK() });
                    }
                    soundEngine.playSnap(0.35);
                    setOpenIndex(isOpen ? null : idx);
                  }}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${idx}`}
                  className="w-full min-h-[68px] py-5 flex items-center justify-between gap-6 text-left cursor-pointer group"
                >
                  <span
                    className={`font-sans text-base sm:text-lg font-bold transition-colors ${
                      isOpen ? 'text-[#0A0A0A]' : 'text-[#0A0A0A]/80 group-hover:text-[#0A0A0A]'
                    }`}
                  >
                    {faq.question}
                  </span>
                  <span
                    className={`w-9 h-9 shrink-0 flex items-center justify-center transition-colors ${
                      isOpen ? 'bg-[#FFD400] text-[#0A0A0A]' : 'text-[#0A0A0A]/65 group-hover:bg-[#0A0A0A] group-hover:text-[#EDE9E0]'
                    }`}
                  >
                    <PlusIcon
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-45' : ''
                      }`}
                    />
                  </span>
                </button>
                <div
                  id={`faq-panel-${idx}`}
                  className="accordion-body"
                  data-open={isOpen ? 'true' : 'false'}
                >
                  <div className="accordion-inner">
                    <p className="pb-6 text-sm sm:text-base text-[#0A0A0A]/72 leading-relaxed max-w-[65ch]">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQS.map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
              },
            })),
          }),
        }}
      />
    </section>
  );
}
