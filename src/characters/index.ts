export { CharacterAssetStudio } from './components/CharacterAssetStudio';
export { ModularCharacterStudioController } from './studioScene';
export type { StudioViewMode } from './studioScene';
export { createModularCharacter } from './builder';
export { updateCharacterRig, moveCharacterToward, dampCharacterYaw } from './animator';
export {
  createBrickPalletProp,
  createBrickWallProp,
  createBucketAndConeProp,
  createBuildingFrameProp,
  createCementBagsProp,
  createPresentationBoardProp,
  createSandPileProp,
  createScaffoldingProp,
  createSitCrateProp,
  createWheelbarrowProp,
} from './props';
export { ASSET_PALETTE, CHARACTER_ACTIONS, CHARACTER_PRESETS } from './types';
export type {
  ActionOption,
  CharacterAction,
  CharacterPresetId,
  CharacterPresetInfo,
  ModularCharacterRig,
} from './types';
