import { entities, evolutionStages, getEntityById } from '@/data/entities';
import { EXTINCTION_EVENTS } from '@/data/studio';
import { GUIDED_TOURS } from '@/data/studio/toursAndQuiz';
import type { MuseumEntity } from '@/types/museum';
import type {
  ExplorerMessage,
  ExplorerPageContext,
  ExplorerResponse,
} from './explorerTypes';

/**
 * Optional extension adapter if the site later adds a live LLM endpoint
 * (for example, `POST /api/explorer`). Keep grounded strictly in MUSEO's catalog.
 */
export interface ExplorerBrainAdapter {
  query: (
    question: string,
    context: ExplorerPageContext,
    history: ExplorerMessage[]
  ) => Promise<ExplorerResponse>;
}

const ROUTE_LABELS: Array<{ match: (p: string) => boolean; label: string }> = [
  { match: (p) => p === '/', label: 'Main Entrance' },
  { match: (p) => p.startsWith('/time-machine'), label: '3D Time Machine' },
  { match: (p) => p.startsWith('/hall'), label: 'Grand Museum Hall' },
  { match: (p) => p.startsWith('/compare'), label: 'Chrono Comparator' },
  { match: (p) => p.startsWith('/evolution'), label: 'Deep Time Timeline' },
  { match: (p) => p.startsWith('/profile'), label: 'Collector Passport' },
  { match: (p) => p.startsWith('/museum/'), label: 'Specimen Dossier' },
  { match: (p) => p.startsWith('/museum'), label: 'Specimen Collection' },
];

export function resolvePageContext(
  pathname: string | null,
  activeEntityId: string | null
): ExplorerPageContext {
  const safePath = pathname || '/';
  const routeEntityId = safePath.startsWith('/museum/')
    ? safePath.replace('/museum/', '').split('/')[0] || null
    : null;
  const resolvedId = activeEntityId ?? routeEntityId;
  const entity = resolvedId ? getEntityById(resolvedId) : undefined;
  const pageLabel =
    ROUTE_LABELS.find((r) => r.match(safePath))?.label ?? 'MUSEO Archive';

  return {
    pathname: safePath,
    pageLabel,
    activeEntityId: entity?.id ?? null,
    activeEntityName: entity?.name ?? null,
    activeEntityPeriod: entity?.periodLabel ?? null,
  };
}

function formatAge(entity: MuseumEntity): string {
  if (entity.yearsAgo >= 1_000_000_000) {
    return `${(entity.yearsAgo / 1_000_000_000).toFixed(2)} billion years ago`;
  }
  if (entity.yearsAgo >= 1_000_000) {
    return `${(entity.yearsAgo / 1_000_000).toFixed(1)} million years ago`;
  }
  return `${entity.yearsAgo.toLocaleString('en-US')} years ago`;
}

export function getContextualGreeting(context: ExplorerPageContext): string {
  if (context.activeEntityName) {
    return `Examining ${context.activeEntityName}? Ask me its age, discovery story, or why it matters!`;
  }
  if (context.pathname.startsWith('/hall')) {
    return 'Welcome to the Grand Hall! Use WASD or click the floor to glide—ask me about any wing.';
  }
  if (context.pathname.startsWith('/time-machine')) {
    return 'Ready to travel 4.54 billion years? Ask about any era or extinction event.';
  }
  if (context.pathname.startsWith('/compare')) {
    return 'Comparing specimens side by side? Ask me which fossils or artifacts pair best!';
  }
  if (context.pathname.startsWith('/museum')) {
    return `Browsing ${entities.length} verified specimens! Ask me about any fossil, relic, or civilization.`;
  }
  return 'Ahoy, fellow explorer! Ask me about fossils, ancient artifacts, dinosaurs, or where to go in MUSEO.';
}

export function getSuggestedQuestions(context: ExplorerPageContext): string[] {
  if (context.activeEntityName) {
    return [
      `How old is ${context.activeEntityName}?`,
      `Who discovered it?`,
      `Tell me a fun fact about it`,
      `Where is it kept today?`,
    ];
  }
  if (context.pathname.startsWith('/hall')) {
    return [
      'How do I navigate the Grand Hall?',
      'Which specimens should I inspect first?',
      'Tell me a museum joke',
    ];
  }
  if (context.pathname.startsWith('/time-machine')) {
    return [
      'What happened in the K-Pg extinction?',
      'What is the oldest fossil here?',
      'Explain deep time simply',
    ];
  }
  return [
    'What is the oldest specimen in MUSEO?',
    'Tell me about T. rex',
    'How do I use the Grand Hall?',
    'Tell me about ancient artifacts',
  ];
}

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOPWORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'for', 'to', 'is', 'are', 'was', 'were',
  'what', 'which', 'where', 'when', 'who', 'why', 'how', 'tell', 'me', 'about',
  'can', 'you', 'please', 'explain', 'show', 'give', 'more', 'this', 'that',
  'it', 'its', 'some', 'any', 'do', 'does', 'did', 'and', 'or', 'with',
]);

function extractTokens(q: string): string[] {
  return normalize(q)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function scoreEntityMatch(entity: MuseumEntity, normQ: string, tokens: string[]): number {
  const hayName = normalize(entity.name);
  const hayId = normalize(entity.id.replace(/-/g, ' '));
  let score = 0;

  if (normQ.includes(hayName)) score += 12;
  if (normQ.includes(hayId)) score += 10;

  // Helpful common shorthand aliases for real cataloged items
  if (
    (normQ.includes('t rex') || normQ.includes('trex') || normQ.includes('tyrannosaurus')) &&
    (hayName.includes('tyrannosaurus') || hayId.includes('trex') || hayId.includes('tyrannosaurus'))
  ) {
    score += 12;
  }
  if (normQ.includes('rosetta') && hayName.includes('rosetta')) score += 12;
  if (normQ.includes('antikythera') && hayName.includes('antikythera')) score += 12;
  if (normQ.includes('trilobite') && hayName.includes('trilobite')) score += 10;
  if (normQ.includes('stromatolite') && hayName.includes('stromatolite')) score += 10;
  if (normQ.includes('tut') && hayName.includes('tutankhamun')) score += 10;

  const fullText = normalize(
    `${entity.name} ${entity.category} ${entity.periodLabel} ${entity.currentLocation} ${entity.material ?? ''} ${entity.placeOfDiscovery ?? ''}`
  );
  for (const tok of tokens) {
    if (hayName.includes(tok)) score += 3;
    else if (fullText.includes(tok)) score += 1;
  }
  return score;
}

function findBestEntity(q: string, fallbackId: string | null): MuseumEntity | null {
  const normQ = normalize(q);
  const tokens = extractTokens(q);

  let best: MuseumEntity | null = null;
  let bestScore = 0;
  for (const entity of entities) {
    const score = scoreEntityMatch(entity, normQ, tokens);
    if (score > bestScore) {
      bestScore = score;
      best = entity;
    }
  }
  if (best && bestScore >= 3) return best;

  // Support natural follow-ups referencing current exhibit or last mentioned item
  const isFollowUp = /\b(it|its|this|that|there|fact|age|old|where|who|made|material|why|size|dimensions|discovered|excavated|location|kept|story|more)\b/.test(
    normQ
  );
  if (isFollowUp && fallbackId) {
    return getEntityById(fallbackId) ?? null;
  }
  return null;
}

function getDiscoverer(entity: MuseumEntity): string | null {
  if ('excavatedBy' in entity && entity.excavatedBy) return entity.excavatedBy;
  if ('discoverer' in entity && entity.discoverer) return entity.discoverer;
  return null;
}

function getDiscoveryPlace(entity: MuseumEntity): string | null {
  if ('placeOfDiscovery' in entity && entity.placeOfDiscovery) {
    return entity.placeOfDiscovery;
  }
  if ('origin' in entity && entity.origin) return entity.origin;
  return null;
}

function buildEntityReply(entity: MuseumEntity, normQ: string): ExplorerResponse {
  const ageStr = formatAge(entity);
  const discoverer = getDiscoverer(entity);
  const place = getDiscoveryPlace(entity);
  const action = {
    label: `Open ${entity.name}`,
    href: `/museum/${entity.id}`,
    entityId: entity.id,
  };

  if (/\b(old|age|when|date|year|million|billion|period|era)\b/.test(normQ)) {
    return {
      text: `${entity.name} dates back to the ${entity.periodLabel}—about ${ageStr}. ${entity.hook ?? ''}`.trim(),
      expression: 'explaining',
      gesture: 'present',
      referencedEntityId: entity.id,
      action,
      suggestedFollowUps: ['Where is it kept today?', 'Tell me a fun fact about it', 'Why does it matter?'],
    };
  }

  if (/\b(where|kept|museum|location|today|find|found|discovered|place|country|origin)\b/.test(normQ) && !/\bwho\b/.test(normQ)) {
    const originNote = place ? ` It was found at ${place}.` : '';
    return {
      text: `Today, ${entity.name} is curated at ${entity.currentLocation}.${originNote}`,
      expression: 'explaining',
      gesture: 'point',
      referencedEntityId: entity.id,
      action,
      suggestedFollowUps: ['Who discovered it?', 'How old is it?', 'What is it made of?'],
    };
  }

  if (/\b(who|discover|excavat|creator|made by)\b/.test(normQ)) {
    if (discoverer) {
      const dateNote = entity.discoveryDate ? ` (${entity.discoveryDate})` : '';
      return {
        text: `${entity.name} is credited to ${discoverer}${dateNote}. ${place ? `Site: ${place}.` : ''}`.trim(),
        expression: 'happy',
        gesture: 'tip-hat',
        referencedEntityId: entity.id,
        action,
        suggestedFollowUps: ['Where is it kept today?', 'Tell me a fun fact about it'],
      };
    }
    if ('creator' in entity && entity.creator) {
      return {
        text: `${entity.name} is attributed to ${entity.creator}.`,
        expression: 'explaining',
        gesture: 'present',
        referencedEntityId: entity.id,
        action,
      };
    }
    return {
      text: `MUSEO's record for ${entity.name} does not list a single discoverer name, though it notes current curation at ${entity.currentLocation}.`,
      expression: 'confused',
      gesture: 'shrug',
      referencedEntityId: entity.id,
      action,
    };
  }

  if (/\b(material|made of|size|dimension|big|large|condition|tall|long)\b/.test(normQ)) {
    const mat = entity.material ? `Material: ${entity.material}.` : '';
    const dim = entity.dimensions ? ` Dimensions: ${entity.dimensions}.` : '';
    const cond = entity.condition ? ` Condition: ${entity.condition}.` : '';
    const body = `${mat}${dim}${cond}`.trim() || `Detailed measurements aren't listed in the summary for ${entity.name}.`;
    return {
      text: `${entity.name} — ${body}`,
      expression: 'curious',
      gesture: 'adjust-glasses',
      referencedEntityId: entity.id,
      action,
      suggestedFollowUps: ['Why does it matter?', 'Tell me a fun fact about it'],
    };
  }

  if (/\b(fact|fun|trivia|cool|surprise|secret|interesting)\b/.test(normQ) && entity.facts?.length) {
    const fact = entity.facts[Math.floor(Math.random() * entity.facts.length)];
    return {
      text: `Field note on ${entity.name}: ${fact}`,
      expression: 'excited',
      gesture: 'point',
      referencedEntityId: entity.id,
      action,
      triggersCelebrate: false,
      suggestedFollowUps: ['Why does it matter?', 'How old is it?'],
    };
  }

  if (/\b(why|matter|important|significance)\b/.test(normQ)) {
    return {
      text: entity.whyItMatters || entity.significance,
      expression: 'encouraging',
      gesture: 'present',
      referencedEntityId: entity.id,
      action,
      suggestedFollowUps: ['Tell me a fun fact about it', 'Where is it kept today?'],
    };
  }

  // Rich concise overview
  const firstSentence = entity.story
    ? entity.story.split('. ').slice(0, 2).join('. ').replace(/\.$/, '') + '.'
    : entity.significance;
  return {
    text: `${entity.name} (${entity.periodLabel}, ${ageStr}). ${firstSentence}`,
    expression: 'explaining',
    gesture: 'present',
    referencedEntityId: entity.id,
    action,
    suggestedFollowUps: ['Where is it kept today?', 'Who discovered it?', 'Tell me a fun fact about it'],
  };
}

/**
 * Local zero-hallucination museum knowledge engine grounded strictly in
 * MUSEO's verified `entities`, `evolutionStages`, `EXTINCTION_EVENTS`, and `GUIDED_TOURS`.
 */
export async function queryMuseumExplorer(
  rawQuestion: string,
  context: ExplorerPageContext,
  lastReferencedEntityId: string | null,
  history: ExplorerMessage[],
  externalAdapter?: ExplorerBrainAdapter
): Promise<ExplorerResponse> {
  if (externalAdapter) {
    return externalAdapter.query(rawQuestion, context, history);
  }

  const normQ = normalize(rawQuestion);
  if (!normQ) {
    return {
      text: 'Go ahead—ask me about any specimen, era, or museum gallery!',
      expression: 'encouraging',
      gesture: 'wave',
    };
  }

  // Goodbye intent -> triggers signature salute + wave + walk-out
  if (/\b(bye|goodbye|see you|farewell|later|close|exit)\b/.test(normQ)) {
    return {
      text: 'Splendid expedition! I will tip my hat and head back to the archives. Call me anytime!',
      expression: 'goodbye',
      gesture: 'salute',
      triggersGoodbye: true,
    };
  }

  // Greetings
  if (/^(hi|hello|hey|greetings|howdy|good morning|good afternoon|good evening)\b/.test(normQ)) {
    return {
      text: `Hello, explorer! We're currently in ${context.pageLabel}. ${
        context.activeEntityName
          ? `Want the field scoop on ${context.activeEntityName}?`
          : 'Which fossil, artifact, or ancient civilization sparks your curiosity?'
      }`,
      expression: 'happy',
      gesture: 'wave',
      suggestedFollowUps: getSuggestedQuestions(context),
    };
  }

  // Friendly archaeologist humor
  if (/\b(joke|funny|laugh|humor|pun)\b/.test(normQ)) {
    const jokes = [
      'Why did the archaeologist go broke? Because their career was in ruins! Good thing MUSEO is free.',
      'What do you call a sleeping T. rex? A dino-snore! Still, keep your flashlight off its heels in the Grand Hall.',
      'My satchel has a brush, a camera, and zero regrets about dusting off 3.48-billion-year-old stromatolites.',
    ];
    return {
      text: jokes[Math.floor(Math.random() * jokes.length)]!,
      expression: 'laughing',
      gesture: 'clap-cheer',
      suggestedFollowUps: ['Tell me about T. rex', 'What is the oldest specimen in MUSEO?'],
    };
  }

  // Thanks / praise
  if (/\b(thank|thanks|awesome|cool|great|amazing|brilliant|nice)\b/.test(normQ)) {
    return {
      text: 'Happy to help! Curating 4.54 billion years is way more fun with company.',
      expression: 'encouraging',
      gesture: 'tip-hat',
      triggersCelebrate: true,
    };
  }

  // Oldest / youngest specimen questions
  if (/\b(oldest|earliest|first fossil|most ancient)\b/.test(normQ)) {
    const oldest = [...entities].sort((a, b) => b.yearsAgo - a.yearsAgo)[0];
    if (oldest) {
      return {
        text: `Our oldest cataloged specimen is ${oldest.name} (${oldest.periodLabel}, ${formatAge(oldest)}). ${oldest.hook ?? ''}`.trim(),
        expression: 'excited',
        gesture: 'point',
        referencedEntityId: oldest.id,
        action: { label: `Open ${oldest.name}`, href: `/museum/${oldest.id}`, entityId: oldest.id },
        suggestedFollowUps: ['Where is it kept today?', 'Who discovered it?', 'Tell me a fun fact about it'],
      };
    }
  }

  // Deep time explanation
  if (/\b(deep time|4\.5|4\.54|billion years|earth history|explain.*time)\b/.test(normQ)) {
    return {
      text: `Deep time compresses 4.54 billion years of Earth history across ${evolutionStages.length} major stages here in MUSEO—from primordial Archean stromatolites to human antiquity. Imagine a 24-hour clock: humans show up in the final few seconds!`,
      expression: 'surprised',
      gesture: 'present',
      action: { label: 'Open Time Machine', href: '/time-machine' },
      suggestedFollowUps: ['What happened in the K-Pg extinction?', 'What is the oldest specimen in MUSEO?'],
    };
  }

  // Extinction events (from verified studio data)
  if (/\b(extinct|extinction|asteroid|k-pg|kpg|meteor|wipeout)\b/.test(normQ)) {
    const kpg =
      EXTINCTION_EVENTS.find((e) => e.id.toLowerCase().includes('kpg') || e.name.toLowerCase().includes('cretaceous')) ??
      EXTINCTION_EVENTS[0];
    if (kpg) {
      return {
        text: `${kpg.name} (${kpg.ageMa} Ma, ~${kpg.speciesLostPercent}% species lost): ${kpg.summary} Primary cause: ${kpg.primaryCause}.`,
        expression: 'surprised',
        gesture: 'present',
        action: { label: 'Explore Time Machine', href: '/time-machine' },
        suggestedFollowUps: ['Tell me about T. rex', 'Open the Grand Hall'],
      };
    }
  }

  // Navigation & MUSEO features
  if (/\b(grand hall|walk|wasd|controls|navigate|torch|radar|map|wing)\b/.test(normQ)) {
    return {
      text: 'In the Grand Hall, drag to look, click the floor to glide, move with WASD (Shift to sprint), press E to inspect a specimen, F for Torch, and use the bottom-right floor plan radar to jump between Paleontology, Antiquities, Deep Time, and Megafauna!',
      expression: 'encouraging',
      gesture: 'point',
      action: { label: 'Enter Grand Hall', href: '/hall' },
      suggestedFollowUps: ['How do I compare specimens?', 'What tours exist?'],
    };
  }

  if (/\b(compare|side by side|difference)\b/.test(normQ)) {
    return {
      text: 'Use the Chrono Comparator to inspect two verified specimens side by side—scale, era, material, and discovery timeline all line up cleanly.',
      expression: 'explaining',
      gesture: 'present',
      action: { label: 'Open Comparator', href: '/compare' },
    };
  }

  if (/\b(tour|guide me|start|first|recommend|where should i)\b/.test(normQ)) {
    const tour = GUIDED_TOURS[0];
    if (tour) {
      return {
        text: `Try our curated "${tour.title}" (${tour.durationLabel}): ${tour.subtitle} You can also browse all ${entities.length} verified specimens or press the Search button above.`,
        expression: 'happy',
        gesture: 'present',
        action: { label: 'Browse Collection', href: '/museum' },
        suggestedFollowUps: ['Tell me about T. rex', 'What is the oldest specimen in MUSEO?'],
      };
    }
  }

  // Dinosaurs summary (strictly cataloged fossils)
  if (/\b(dinosaur|dinosaurs|prehistoric|fossil|fossils)\b/.test(normQ) && !findBestEntity(rawQuestion, null)) {
    const fossils = entities.filter((e) => e.type === 'fossil');
    const sample = fossils.slice(0, 3).map((f) => f.name).join(', ');
    return {
      text: `MUSEO curates ${fossils.length} verified fossil specimens—including ${sample}. Ask me about any one of them, or step into the Collection to inspect them in 3D!`,
      expression: 'excited',
      gesture: 'point',
      action: { label: 'View Collection', href: '/museum' },
      suggestedFollowUps: ['What is the oldest specimen in MUSEO?', 'Tell me about T. rex'],
    };
  }

  // Artifacts / civilizations summary
  if (/\b(artifact|artifacts|civilization|civilizations|ancient|antiquit|relic|statue|coin|egypt|greece|rome)\b/.test(normQ) && !findBestEntity(rawQuestion, null)) {
    const artifacts = entities.filter((e) => e.type !== 'fossil');
    const sample = artifacts.slice(0, 3).map((a) => a.name).join(', ');
    return {
      text: `MUSEO houses ${artifacts.length} cultural artifacts and antiquities—like ${sample}. Name one and I'll pull its exact archival record!`,
      expression: 'explaining',
      gesture: 'present',
      action: { label: 'Browse Collection', href: '/museum' },
      suggestedFollowUps: ['Tell me about the Rosetta Stone', 'Tell me about Antikythera'],
    };
  }

  // Specific catalog entity lookup (or context follow-up)
  const fallbackId = lastReferencedEntityId ?? context.activeEntityId;
  const matched = findBestEntity(rawQuestion, fallbackId);
  if (matched) {
    return buildEntityReply(matched, normQ);
  }

  // Honest fallback — never invent historical facts!
  return {
    text: `My field notebook only covers MUSEO's verified catalog (${entities.length} fossils & artifacts, Earth stages, and gallery navigation), and I don't have confirmed data on that exact question. Try asking about a specific specimen like T. rex, Rosetta Stone, or Pilbara Stromatolite!`,
    expression: 'confused',
    gesture: 'shrug',
    suggestedFollowUps: getSuggestedQuestions(context),
  };
}
