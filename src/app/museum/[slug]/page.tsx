'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, notFound } from 'next/navigation';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { getEntityBySlug, entities } from '@/data/entities';
import { isCulturalArtifact, isFossil } from '@/types/museum';
import { Specimen3DViewer, LightingPreset } from '@/components/canvas/Specimen3DViewer';
import { MuseumAudioGuide } from '@/components/audio/MuseumAudioGuide';
import { ArchivalCertificateModal } from '@/components/certificate/ArchivalCertificateModal';
import { useAppStore } from '@/stores/useAppStore';
import { useCollectorStore } from '@/stores/useCollectorStore';
import { useGlobalSound } from '@/hooks/useGlobalSound';
import { getMuseumProvenance } from '@/utils/museumLinks';
import { ArrowUpRightIcon } from '@/components/landing/LandingIcons';

export default function EntityPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const entity = getEntityBySlug(slug);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const { playClick, playStamp, playBookmark, playMintCert } = useGlobalSound();
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('museum');
  const [wireframe, setWireframe] = useState(false);

  const [mounted, setMounted] = useState(false);
  const { stamps, toggleStamp, init: initCollector } = useCollectorStore();
  const collectedStamp = mounted && entity ? stamps.includes(entity.id) : false;

  useEffect(() => {
    setMounted(true);
    initCollector();
  }, [initCollector]);

  const [isCertOpen, setIsCertOpen] = useState(false);
  const [snapshotDataUrl, setSnapshotDataUrl] = useState<string | null>(null);

  const performanceMode = useAppStore((s) => s.performanceMode);
  const isHighQ = performanceMode === 'high';

  const handleCollectStamp = () => {
    if (!entity) return;
    const isNowStamped = toggleStamp(entity.id);
    if (isNowStamped) playStamp();
    else playBookmark();
  };

  const handleOpenCertificate = () => {
    playMintCert();
    try {
      const canvas = canvasContainerRef.current?.querySelector('canvas');
      if (canvas) {
        setSnapshotDataUrl(canvas.toDataURL('image/png'));
      }
    } catch (err) {
      console.warn('Canvas snapshot error:', err);
    }
    setIsCertOpen(true);
  };

  if (!entity) {
    notFound();
  }

  const provenance = getMuseumProvenance(entity.currentLocation, entity.id);
  const discovererName = isFossil(entity) ? entity.excavatedBy : entity.discoverer;
  const discoverySite =
    entity.placeOfDiscovery || (isCulturalArtifact(entity) ? entity.origin : undefined) || 'Archival field locality';
  const discoveryYear = entity.discoveryDate || 'Historical archive';

  const related = entities
    .filter(
      (e) =>
        e.id !== entity.id &&
        (e.category === entity.category ||
          Math.abs(Math.log10(e.yearsAgo + 1) - Math.log10(entity.yearsAgo + 1)) < 1.5)
    )
    .slice(0, 3);

  const ageDisplay =
    entity.yearsAgo > 1_000_000
      ? `${(entity.yearsAgo / 1_000_000).toFixed(1)} million years ago`
      : `${entity.yearsAgo.toLocaleString()} years ago`;

  const museumMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${provenance.institutionName} ${provenance.cityCountry}`
  )}`;
  const siteMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(discoverySite)}`;

  return (
    <main className="min-h-screen bg-[#EDE9E0] text-[#0A0A0A] flex flex-col lg:flex-row pt-16 md:pt-[72px]">
      {/* Left Sticky 3D Darkroom Chamber */}
      <div className="w-full lg:w-1/2 h-[60vh] lg:h-[calc(100vh-72px)] lg:sticky lg:top-[72px] bg-[#0A0A0A] text-[#EDE9E0] relative border-b lg:border-b-0 lg:border-r border-white/15 flex flex-col justify-between p-5 sm:p-8">
        {/* Top Controls Rail */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/museum"
            onClick={() => playClick()}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-white/25 bg-[#0A0A0A]/85 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-colors"
          >
            <span>← Collection</span>
          </Link>

          <div className="flex items-center border border-white/20 bg-[#0A0A0A]/90 divide-x divide-white/20 font-mono text-[10px]">
            {(['museum', 'dramatic'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  playClick();
                  setLightingPreset(preset);
                }}
                aria-pressed={lightingPreset === preset}
                className={`min-h-[44px] px-3 uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                  lightingPreset === preset
                    ? 'bg-[#FFD400] text-[#0A0A0A] font-bold'
                    : 'text-[#EDE9E0]/75 hover:bg-white/10'
                }`}
              >
                {preset}
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                playClick();
                setWireframe((w) => !w);
              }}
              aria-pressed={wireframe}
              className={`min-h-[44px] px-3 uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                wireframe
                  ? 'bg-[#EDE9E0] text-[#0A0A0A] font-bold'
                  : 'text-[#EDE9E0]/75 hover:bg-white/10'
              }`}
            >
              Wireframe
            </button>
          </div>
        </div>

        {/* Interactive 3D Viewport */}
        <div
          ref={canvasContainerRef}
          data-lenis-prevent
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
        >
          <Canvas
            camera={{ position: [0, 0, 4.5], fov: 45 }}
            dpr={isHighQ ? [1, 1.5] : [1, 1]}
            performance={{ min: 0.5 }}
            gl={{
              alpha: true,
              antialias: isHighQ,
              powerPreference: 'high-performance',
              stencil: false,
              depth: true,
            }}
          >
            <Specimen3DViewer
              entity={entity}
              lightingPreset={lightingPreset}
              autoRotate={false}
              wireframe={wireframe}
              explodedView={false}
              showLaserPlane={false}
              showCaliper={false}
              showAnnotations={false}
              enablePostprocessing={false}
            />
          </Canvas>
        </div>

        {/* Bottom Status Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/12 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/65 pointer-events-none">
          <span>
            Pass: <strong className="text-[#FFD400]">{lightingPreset}</strong> · Drag to orbit · Scroll to zoom
          </span>
          <Link
            href={`/compare?item1=${entity.id}`}
            onClick={() => playClick()}
            className="pointer-events-auto inline-flex items-center gap-1.5 min-h-[44px] px-4 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-bold transition-colors"
          >
            <span>Compare 3D</span>
            <ArrowUpRightIcon className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Right Warm Museum Paper Complete Field Dossier */}
      <div className="w-full lg:w-1/2 min-h-screen px-5 sm:px-8 lg:px-14 py-12 sm:py-16">
        <div className="max-w-2xl mx-auto lg:mx-0">
          {/* Meta Header & Passport Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#0A0A0A]/20 mb-8">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]">
              <span className="bg-[#0A0A0A] text-[#FFD400] px-2.5 py-1 font-bold">
                {entity.periodLabel}
              </span>
              <span className="text-[#0A0A0A]/75 font-bold">{entity.category}</span>
              <span className="text-[#0A0A0A]/50 tabular-nums">· {provenance.catalogId}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenCertificate}
                className="min-h-[44px] px-4 border border-[#0A0A0A]/30 text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
              >
                Certificate
              </button>

              <button
                type="button"
                onClick={handleCollectStamp}
                className={`min-h-[44px] px-4 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                  collectedStamp
                    ? 'bg-[#FFD400] border-[#0A0A0A] text-[#0A0A0A]'
                    : 'bg-[#0A0A0A] border-[#0A0A0A] text-[#EDE9E0] hover:bg-[#FFD400] hover:text-[#0A0A0A]'
                }`}
              >
                {collectedStamp ? 'Stamped' : 'Stamp Passport'}
              </button>
            </div>
          </div>

          <h1 className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.045em] leading-[0.94] text-[#0A0A0A] mb-3">
            {entity.name}
          </h1>

          {entity.hook && (
            <p className="font-sans text-base sm:text-lg font-semibold text-[#0A0A0A]/88 mb-6 leading-snug">
              {entity.hook}
            </p>
          )}

          {/* At-a-Glance Field Dossier Strip (Location / Discoverer / Date / Museum) */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 border border-[#0A0A0A]/25 bg-white/55 divide-y sm:divide-y-0 sm:gap-px sm:bg-[#0A0A0A]/20 mb-8">
            <div className="bg-[#EDE9E0] p-4">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A0A0A]/58 mb-1">
                Where Found (Discovery Site)
              </dt>
              <dd className="font-sans text-sm font-bold text-[#0A0A0A] leading-snug">
                {discoverySite}
              </dd>
            </div>
            <div className="bg-[#EDE9E0] p-4">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A0A0A]/58 mb-1">
                {isFossil(entity) ? 'Excavated / Discovered By' : 'Discovered By'}
              </dt>
              <dd className="font-sans text-sm font-bold text-[#0A0A0A] leading-snug">
                {discovererName || 'Historical museum archive'}
              </dd>
            </div>
            <div className="bg-[#EDE9E0] p-4">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A0A0A]/58 mb-1">
                When Discovered
              </dt>
              <dd className="font-mono text-xs font-bold text-[#0A0A0A] tabular-nums">
                {discoveryYear}
              </dd>
            </div>
            <div className="bg-[#EDE9E0] p-4">
              <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A0A0A]/58 mb-1">
                Real Location Today
              </dt>
              <dd className="font-sans text-sm font-bold text-[#0A0A0A] leading-snug">
                {provenance.institutionName} ({provenance.cityCountry})
              </dd>
            </div>
          </dl>

          {/* Audio Guide */}
          <div className="mb-10">
            <MuseumAudioGuide entity={entity} />
          </div>

          {/* Full Story & Historical Context */}
          <section className="py-8 border-t border-[#0A0A0A]/20">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#0A0A0A]/62 mb-4">
              The Full Story &amp; Historical Significance
            </h2>
            <p className="font-sans text-base leading-relaxed text-[#0A0A0A]/86 mb-4">
              {entity.story || entity.significance}
            </p>
            {entity.story && entity.significance && entity.significance !== entity.story && (
              <p className="font-sans text-sm leading-relaxed text-[#0A0A0A]/72 border-l-2 border-[#0A0A0A]/30 pl-4">
                {entity.significance}
              </p>
            )}
          </section>

          {/* What You Have To Know — Key Verified Facts + Why It Matters */}
          {((entity.facts && entity.facts.length > 0) || entity.whyItMatters) && (
            <section className="py-8 border-t border-[#0A0A0A]/20">
              <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#0A0A0A] mb-5">
                <span className="w-2 h-2 bg-[#FFD400] border border-[#0A0A0A]" />
                <span>What You Have To Know</span>
              </div>

              {entity.facts && entity.facts.length > 0 && (
                <ol className="space-y-3 mb-6">
                  {entity.facts.map((fact, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-4 p-4 border border-[#0A0A0A]/18 bg-white/50"
                    >
                      <span className="font-mono text-xs font-bold text-[#0A0A0A] bg-[#FFD400] px-2 py-0.5 tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-sans text-sm font-medium leading-relaxed text-[#0A0A0A]/88">
                        {fact}
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              {entity.whyItMatters && (
                <div className="bg-[#0A0A0A] text-[#EDE9E0] p-5 sm:p-6 border border-[#0A0A0A]">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD400] mb-2">
                    Why It Matters Today
                  </span>
                  <p className="font-sans text-sm sm:text-base leading-relaxed text-[#EDE9E0]/92">
                    {entity.whyItMatters}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Real Location & Museum Access Card */}
          <section className="py-8 border-t border-[#0A0A0A]/20">
            <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#0A0A0A]/62 mb-5">
              Real Location, Museum Vault &amp; Access
            </h2>
            <div className="border border-[#0A0A0A]/25 bg-white/50 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="block font-sans text-lg font-extrabold uppercase tracking-[-0.02em] text-[#0A0A0A]">
                    {provenance.institutionName}
                  </span>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[#0A0A0A]/65 mt-1">
                    {provenance.cityCountry} · {provenance.curatorialTier}
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] bg-[#0A0A0A] text-[#FFD400] px-2.5 py-1 tabular-nums">
                  {provenance.catalogId}
                </span>
              </div>

              <div className="pt-4 border-t border-[#0A0A0A]/15 grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                <div>
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">
                    Department / Gallery
                  </span>
                  <span className="text-[#0A0A0A] font-bold">{provenance.archiveSection}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">
                    Recorded Find Spot
                  </span>
                  <span className="text-[#0A0A0A] font-bold">{discoverySite}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <a
                  href={provenance.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 bg-[#0A0A0A] text-[#FFD400] hover:bg-[#FFD400] hover:text-[#0A0A0A] border border-[#0A0A0A] font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-colors"
                >
                  <span>Official {provenance.shortName}</span>
                  <ArrowUpRightIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={museumMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-[#0A0A0A]/30 text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  <span>Museum Map</span>
                  <ArrowUpRightIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={siteMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-[#0A0A0A]/30 text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-[#EDE9E0] font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors"
                >
                  <span>Discovery Site Map</span>
                  <ArrowUpRightIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </section>

          {/* Technical Catalog & Provenance Metadata */}
          <section className="py-8 border-t border-[#0A0A0A]/20">
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#0A0A0A]/58 mb-5">
              <span>Catalog Specification</span>
              <span className="tabular-nums">#{entity.id}</span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 font-mono text-xs">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Age</dt>
                <dd className="text-[#0A0A0A] font-bold tabular-nums">
                  {entity.ageMa ? `${entity.ageMa} Ma (${ageDisplay})` : ageDisplay}
                </dd>
              </div>
              {entity.material && (
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Material</dt>
                  <dd className="text-[#0A0A0A] font-bold">{entity.material}</dd>
                </div>
              )}
              {entity.dimensions && (
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Dimensions</dt>
                  <dd className="text-[#0A0A0A] font-bold tabular-nums">{entity.dimensions}</dd>
                </div>
              )}
              {entity.condition && (
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Condition</dt>
                  <dd className="text-[#0A0A0A] font-bold">{entity.condition}</dd>
                </div>
              )}
              {entity.authenticity && (
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Authenticity</dt>
                  <dd className="text-[#0A0A0A] font-bold">{entity.authenticity}</dd>
                </div>
              )}
              {isFossil(entity) && (
                <>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Species</dt>
                    <dd className="text-[#0A0A0A] font-bold italic">{entity.species}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Geological Period</dt>
                    <dd className="text-[#0A0A0A] font-bold">{entity.geologicalPeriod}</dd>
                  </div>
                </>
              )}
              {isCulturalArtifact(entity) && (
                <>
                  {entity.origin && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Culture / Origin</dt>
                      <dd className="text-[#0A0A0A] font-bold">{entity.origin}</dd>
                    </div>
                  )}
                  {entity.creator && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Creator / Artisans</dt>
                      <dd className="text-[#0A0A0A] font-bold">{entity.creator}</dd>
                    </div>
                  )}
                  {entity.commissionedBy && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Commissioned By</dt>
                      <dd className="text-[#0A0A0A] font-bold">{entity.commissionedBy}</dd>
                    </div>
                  )}
                  {entity.originalOwner && (
                    <div>
                      <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Original Owner</dt>
                      <dd className="text-[#0A0A0A] font-bold">{entity.originalOwner}</dd>
                    </div>
                  )}
                </>
              )}
              {entity.provenance && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Provenance Notes</dt>
                  <dd className="text-[#0A0A0A] font-bold leading-relaxed">{entity.provenance}</dd>
                </div>
              )}
              {entity.source && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Verified Source</dt>
                  <dd className="text-[#0A0A0A] font-bold">{entity.source}</dd>
                </div>
              )}
              {entity.license && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-[#0A0A0A]/55 mb-1">Archive License</dt>
                  <dd className="text-[#0A0A0A] font-bold">{entity.license}</dd>
                </div>
              )}
            </dl>

            {entity.references && entity.references.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#0A0A0A]/15">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A0A0A]/58 mb-2.5">
                  References &amp; Literature
                </h3>
                <ul className="space-y-1.5 font-mono text-[11px] text-[#0A0A0A]/78">
                  {entity.references.map((ref) => (
                    <li key={ref}>— {ref}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Related Specimens */}
          {related.length > 0 && (
            <section className="py-8 border-t border-[#0A0A0A]/20">
              <h2 className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#0A0A0A]/58 mb-5">
                Adjacent Records
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {related.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/museum/${rel.id}`}
                    onClick={() => playClick()}
                    className="group p-4 border border-[#0A0A0A]/20 hover:bg-[#0A0A0A] hover:text-[#EDE9E0] transition-colors flex flex-col justify-between gap-2 min-h-[88px]"
                  >
                    <span className="font-sans text-sm font-extrabold uppercase tracking-tight leading-snug line-clamp-2 group-hover:text-[#FFD400]">
                      {rel.name}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#0A0A0A]/60 group-hover:text-[#EDE9E0]/68">
                      {rel.periodLabel}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <ArchivalCertificateModal
        entity={entity}
        isOpen={isCertOpen}
        onClose={() => setIsCertOpen(false)}
        snapshotDataUrl={snapshotDataUrl}
      />
    </main>
  );
}
