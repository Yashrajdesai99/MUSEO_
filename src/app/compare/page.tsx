import { Suspense } from 'react';
import { Metadata } from 'next';
import { ChronoComparator } from '@/components/compare/ChronoComparator';
import { ModelLoader } from '@/components/canvas/ModelLoader';

export const metadata: Metadata = {
  title: 'Chrono-Scale 3D Laboratory | Specimen Comparator | MUSEO',
  description:
    'Compare any two specimens from 4.5 billion years of planetary evolution side-by-side in real-time 3D WebGL.',
};

function CompareContent({
  searchParams,
}: {
  searchParams: Promise<{ item1?: string; item2?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-28 flex items-center justify-center bg-[#0A0A0A]">
          <ModelLoader label="Initializing Comparator Lab" theme="dark" />
        </div>
      }
    >
      <ComparePageInner searchParams={searchParams} />
    </Suspense>
  );
}

async function ComparePageInner({
  searchParams,
}: {
  searchParams: Promise<{ item1?: string; item2?: string }>;
}) {
  const resolved = await searchParams;
  return (
    <main className="min-h-screen bg-[#0A0A0A] text-[#EDE9E0] pt-28 sm:pt-32 px-5 sm:px-8 lg:px-12 pb-24">
      <div className="w-full max-w-7xl mx-auto">
        <header className="pb-10 border-b border-white/15 mb-10">
          <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#FFD400] mb-4">
            <span className="w-1.5 h-1.5 bg-[#FFD400]" />
            <span>Wing C · Dual-Specimen Comparator</span>
          </div>
          <h1 className="font-sans text-[clamp(2.6rem,6vw,5.4rem)] font-extrabold uppercase tracking-[-0.045em] leading-[0.9] text-[#EDE9E0] mb-4">
            Compare Lab
          </h1>
          <p className="font-sans text-sm sm:text-base text-[#EDE9E0]/65 max-w-[58ch] leading-relaxed">
            Place any two specimens from 4.54 billion years of Earth history side by side to examine form, material, and temporal separation in real-time 3D.
          </p>
        </header>

        <ChronoComparator
          initialItem1Id={resolved.item1 || 'trex-sue'}
          initialItem2Id={resolved.item2 || 'rosetta-stone'}
        />
      </div>
    </main>
  );
}

export default function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ item1?: string; item2?: string }>;
}) {
  return <CompareContent searchParams={searchParams} />;
}
