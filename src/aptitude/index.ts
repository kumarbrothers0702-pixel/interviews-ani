export { AptitudeStudio } from './components/AptitudeStudio';
export type { AptitudeStudioProps } from './components/AptitudeStudio';
export { QUESTIONS, TOPICS, TOPIC_MAP, getQuestionsByTopic, getThemeForTopic } from './curriculum';
export { ENGINE_REGISTRY } from './engines';
export type { SimulationEngineInstance } from './engines';
export { AptitudeStageController } from './stage';
export { getDefaultParams, paramsAreExperimental } from './types';
export type {
  AptitudeQuestion,
  CalculationStep,
  DifficultyLevel,
  GivenItem,
  ParameterDef,
  PlaybackSpeed,
  RenderQuality,
  SceneFamily,
  SimulationTheme,
  SolvedQuestionData,
  TopicCategory,
  TopicId,
} from './types';
