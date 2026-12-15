/**
 * Strictly maps Collection specimens ONLY to genuine Nano Banana archival museum photographs.
 * Zero 3D-captured / procedural placeholder renders. Records waiting for Nano Banana generation
 * display the archival Deep-Time folio placard inside EntityCard.
 */
export const SPECIMEN_PLATES: Record<string, string> = {
  'zircon-crystal': '/images/collection/zircon-crystal.webp',
  'stromatolite-pilbara': '/images/editorial/plate-stromatolite.jpg',
  'anomalocaris-canadensis': '/images/collection/anomalocaris-canadensis.webp',
  'trilobite-paradoxides': '/images/editorial/plate-trilobite.jpg',
  'archaeopteryx-london': '/images/editorial/plate-archaeopteryx.jpg',
  'stegosaurus-sophie': '/images/collection/stegosaurus-sophie.webp',
  'trex-sue': '/images/editorial/hero-trex-dramatic.jpg',
  'kpg-boundary-clay': '/images/editorial/hero-strata-core.jpg',
  'megalodon-tooth': '/images/collection/megalodon-tooth.webp',
  'lucy-australopithecus': '/images/collection/lucy-australopithecus.webp',
  'acheulean-handaxe': '/images/collection/acheulean-handaxe.webp',
  'otzi-iceman': '/images/editorial/plate-otzi-axe.jpg',
  'tutankhamun-death-mask': '/images/collection/tutankhamun-death-mask.webp',
  'antikythera-mechanism': '/images/editorial/dark-antikythera-macro.jpg',
  'rosetta-stone': '/images/editorial/wing-compare-lab.jpg',
};

export function getSpecimenPlate(entityId: string): string | null {
  return SPECIMEN_PLATES[entityId] ?? null;
}

export function formatShortAge(yearsAgo: number, ageMa?: number): string {
  if (ageMa && ageMa >= 1000) return `${(ageMa / 1000).toFixed(2)} Ga`;
  if (ageMa) return `${ageMa.toLocaleString()} Ma`;
  if (yearsAgo >= 1_000_000_000) return `${(yearsAgo / 1_000_000_000).toFixed(2)} Ga`;
  if (yearsAgo >= 1_000_000) return `${(yearsAgo / 1_000_000).toFixed(1)} Ma`;
  if (yearsAgo >= 1_000) return `${(yearsAgo / 1_000).toFixed(1)} ka`;
  return `${yearsAgo.toLocaleString()} yrs`;
}
