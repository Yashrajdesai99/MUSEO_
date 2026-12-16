export type CompanionState =
  | 'ARRIVING'
  | 'IDLE'
  | 'WATCHING'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'REACTING'
  | 'CELEBRATING'
  | 'GOODBYE'
  | 'HIDDEN';

export type EntranceType = 'jeep' | 'rope' | 'walking' | 'rope-swing';

export type FacialExpression =
  | 'neutral'
  | 'happy'
  | 'curious'
  | 'thinking'
  | 'surprised'
  | 'explaining'
  | 'laughing'
  | 'listening'
  | 'confused'
  | 'excited'
  | 'encouraging'
  | 'goodbye';

export type Viseme = 'rest' | 'small' | 'open' | 'wide' | 'round' | 'teeth';

export type GestureType =
  | 'none'
  | 'wave'
  | 'tip-hat'
  | 'adjust-glasses'
  | 'point'
  | 'chin-think'
  | 'present'
  | 'shrug'
  | 'salute'
  | 'clap-cheer'
  | 'look-around'
  | 'hand-hip'
  | 'cup-ear'
  | 'photo-snap'
  | 'inspect-glass';

export interface ExpressionConfig {
  id: FacialExpression;
  label: string;
  browLeftDeg: number;
  browRightDeg: number;
  browOffsetY: number;
  eyeScaleY: number;
  eyeSquint: number;
  pupilScale: number;
  cheekOpacity: number;
  mouthVariant:
    | 'smile'
    | 'big-smile'
    | 'curious'
    | 'thinking'
    | 'surprised'
    | 'talk'
    | 'laugh'
    | 'listen'
    | 'confused'
    | 'excited'
    | 'warm'
    | 'wave-smile';
  headTiltDeg: number;
  headOffsetY: number;
  defaultGesture: GestureType;
  /** Sustained expressions use null; transient reactions return to neutral/idle after durationMs. */
  durationMs: number | null;
  /** Subtle ambient prop icon ('none' | 'sparkle' | 'question' | 'idea' | 'listen' | 'heart'). */
  badge: 'none' | 'sparkle' | 'question' | 'idea' | 'listen' | 'wave';
}

export interface ExplorerActionLink {
  label: string;
  href: string;
  entityId?: string;
}

export interface ExplorerMessage {
  id: string;
  role: 'explorer' | 'visitor';
  text: string;
  expression?: FacialExpression;
  timestamp: number;
  action?: ExplorerActionLink;
  suggestedFollowUps?: string[];
  /** Optional audio script if spoken differently from display text. */
  speakText?: string;
}

export interface ExplorerPageContext {
  pathname: string;
  pageLabel: string;
  activeEntityId: string | null;
  activeEntityName: string | null;
  activeEntityPeriod: string | null;
}

export interface ExplorerResponse {
  text: string;
  expression: FacialExpression;
  gesture: GestureType;
  referencedEntityId?: string | null;
  topic?: string | null;
  action?: ExplorerActionLink;
  suggestedFollowUps?: string[];
  triggersGoodbye?: boolean;
  triggersCelebrate?: boolean;
}
