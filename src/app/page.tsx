import React from 'react';
import { LandingStageShell } from '@/components/landing/stage/LandingStageShell';
import { LandingNav } from '@/components/landing/LandingNav';
import { HeroMuseumStage } from '@/components/landing/HeroMuseumStage';
import { CinemaManifesto } from '@/components/landing/CinemaManifesto';
import { HorizontalGalleryWall } from '@/components/landing/HorizontalGalleryWall';
import { StrataMonolith } from '@/components/landing/StrataMonolith';
import { ExhibitionPedestal } from '@/components/landing/ExhibitionPedestal';
import { SpecimenLedger } from '@/components/landing/SpecimenLedger';
import { BronzeInstrument } from '@/components/landing/BronzeInstrument';
import { OrrerySection } from '@/components/landing/OrrerySection';
import { TimeMachineSection } from '@/components/signature/TimeMachineSection';
import { ArchitecturalWings } from '@/components/landing/ArchitecturalWings';
import { LandingFAQ } from '@/components/landing/LandingFAQ';
import { ClosingPosterCTA } from '@/components/landing/ClosingPosterCTA';
import { LandingFooter } from '@/components/landing/LandingFooter';

export default function HomePage() {
  return (
    <div className="min-h-screen w-full bg-[#0A0A0A] text-[#EDE9E0]">
      <LandingNav />
      <LandingStageShell>
        <main>
          <HeroMuseumStage />
          <CinemaManifesto />
          <HorizontalGalleryWall />
          <StrataMonolith />
          <ExhibitionPedestal />
          <SpecimenLedger />
          <BronzeInstrument />
          <OrrerySection />
          <TimeMachineSection />
          <ArchitecturalWings />
          <LandingFAQ />
          <ClosingPosterCTA />
        </main>
      </LandingStageShell>
      <LandingFooter />
    </div>
  );
}
