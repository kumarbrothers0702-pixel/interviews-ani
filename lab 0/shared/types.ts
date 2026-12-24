export type TopicId =
  | 'time-and-work'
  | 'pipes-and-cisterns'
  | 'time-speed-distance'
  | 'problems-on-trains'
  | 'simple-compound-interest'
  | 'profit-loss-discount'
  | 'ratio-and-proportion'
  | 'mixtures-and-alligation'
  | 'boats-and-streams'
  | 'probability'
  | 'permutations-combinations'
  | 'clocks'
  | 'averages'
  | 'ages'
  | 'percentages';

export type SceneFamily =
  | 'work_construction'
  | 'liquid_flow'
  | 'motion_vehicle'
  | 'financial_growth'
  | 'quantity_ratio'
  | 'probability_selection'
  | 'clock_angular'
  | 'timeline_age'
  | 'value_redistribution';

export type DifficultyLevel = 'Foundation' | 'Intermediate' | 'Advanced';

export type RenderQuality = 'performance' | 'balanced' | 'high';

export type PlaybackSpeed = 0.5 | 1 | 1.5 | 2;

export interface TopicCategory {
  id: TopicId;
  name: string;
  shortName: string;
  sceneFamily: SceneFamily;
  accentHex: string;
  backdropHex: string;
  description: string;
}

export interface ParameterDef {
  key: string;
  label: string;
  unit: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
}

export interface GivenItem {
  label: string;
  value: string;
}

export interface CalculationStep {
  title: string;
  formula?: string;
  expression: string;
  result: string;
  explanation: string;
  narration: string;
  /** Normalized progress range [0, 1] inside the animation timeline */
  startProgress: number;
  endProgress: number;
}

export interface SolvedQuestionData {
  statement: string;
  given: GivenItem[];
  formula: string;
  steps: CalculationStep[];
  finalAnswer: string;
  answerUnit?: string;
  shortcut?: string;
  /** Numeric metrics forwarded directly to the 3D simulation engine (single source of truth) */
  metrics: Record<string, number>;
}

export interface AptitudeQuestion {
  id: string;
  number: number;
  topicId: TopicId;
  title: string;
  difficulty: DifficultyLevel;
  sceneFamily: SceneFamily;
  sceneVariant: string;
  parameters: ParameterDef[];
  solve: (params: Record<string, number>) => SolvedQuestionData;
}

export interface SimulationTheme {
  backgroundHex: string;
  fogHex: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  accentHex: string;
}

export function getDefaultParams(question: AptitudeQuestion): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of question.parameters) {
    out[p.key] = p.defaultValue;
  }
  return out;
}

export function paramsAreExperimental(
  question: AptitudeQuestion,
  params: Record<string, number>,
): boolean {
  return question.parameters.some((p) => Math.abs((params[p.key] ?? p.defaultValue) - p.defaultValue) > 1e-6);
}
