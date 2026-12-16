export { MuseoExplorerCompanion, type MuseoExplorerCompanionProps } from './MuseoExplorerCompanion';
export {
  ExplorerGLBStage,
  type ExplorerGLBStageProps,
} from './ExplorerGLBStage';
export {
  Explorer25DStage,
  type Explorer25DStageProps,
} from './Explorer25DStage';
export {
  buildExplorer3DRig,
  buildVintageJeep3DRig,
  type Explorer3DRig,
  type VintageJeep3DRig,
} from './explorer3DBuilder';
export { createExplorerTextures, type ExplorerTextureSet } from './explorerTextures';
export { ExplorerAvatarBadge } from './ExplorerAvatarBadge';
export { PexelbabaSprite, type PexelbabaSpriteProps } from './PexelbabaSprite';
export { ALL_EXPRESSIONS, EXPRESSION_CONFIGS } from './explorerExpressions';
export {
  ALL_ENTRANCES,
  ENTRANCE_LABELS,
  canTransition,
  transitionCompanionState,
  pickNextEntrance,
} from './explorerStateMachine';
export {
  resolvePageContext,
  getContextualGreeting,
  getSuggestedQuestions,
  queryMuseumExplorer,
  type ExplorerBrainAdapter,
} from './museumKnowledgeEngine';
export { useExplorerVoice } from './useExplorerVoice';
export type {
  CompanionState,
  EntranceType,
  FacialExpression,
  GestureType,
  Viseme,
  ExplorerMessage,
  ExplorerPageContext,
  ExplorerResponse,
} from './explorerTypes';
