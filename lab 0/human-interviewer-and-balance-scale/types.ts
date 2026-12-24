export type CoinId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type CoinLocation = 'table' | 'left' | 'right';

export type ScaleOutcome = 'left_lighter' | 'right_lighter' | 'balanced';

export type InterviewPhase =
  | 'intro'
  | 'greeting'
  | 'prediction'
  | 'active'
  | 'submitting'
  | 'feedback';

export type InterviewerMood =
  | 'idle'
  | 'speaking'
  | 'observing'
  | 'thinking'
  | 'nodding'
  | 'writing';

export type CameraPreset = 'room' | 'table';

export interface WeighingRecord {
  index: number;
  leftCoins: CoinId[];
  rightCoins: CoinId[];
  outcome: ScaleOutcome;
  timestampSec: number;
}

export interface InterviewAssessment {
  selectedCoin: CoinId;
  actualLighterCoin: CoinId;
  isCorrect: boolean;
  predictedWeighings: number;
  actualWeighings: number;
  minimumWeighings: number;
  exceededPrediction: boolean;
  elapsedSeconds: number;
  uniquelyEstablished: boolean;
  isOptimalStrategy: boolean;
  remainingSuspectCount: number;
  reasoning: string;
  feedbackLine: string;
  classification: 'optimal' | 'correct_extra' | 'lucky_guess' | 'incorrect';
}

export interface OptimalWalkthroughStep {
  step: number;
  title: string;
  leftCoins: CoinId[];
  rightCoins: CoinId[];
  unweighedCoins: CoinId[];
  outcome: ScaleOutcome;
  outcomeLabel: string;
  explanation: string;
}

export interface InterviewSessionState {
  phase: InterviewPhase;
  coinLocations: Record<CoinId, CoinLocation>;
  history: WeighingRecord[];
  predictedWeighings: number | null;
  lastOutcome: ScaleOutcome | null;
  isScaleWeighing: boolean;
  elapsedSeconds: number;
  interviewerMood: InterviewerMood;
  dialogueText: string;
  dialogueNote: string | null;
  assessment: InterviewAssessment | null;
}

export const ALL_COINS: readonly CoinId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const NORMAL_COIN_WEIGHT = 10;
export const LIGHTER_COIN_WEIGHT = 9;
export const MINIMUM_WEIGHINGS = 2;
export const TARGET_DURATION_SECONDS = 120;

export const INTRO_DIALOGUE =
  "Welcome. Let's begin with a simple problem-solving challenge.\n\nThere are nine identical-looking coins in front of you. Eight coins have exactly the same weight, but one coin is lighter than the others.\n\nYou have a balance scale. Your task is to identify the lighter coin using the minimum possible number of weighings.\n\nHow many weighings do you think you will need?";

export const APPROACH_DIALOGUE = 'Alright. Show me your approach.';
export const POST_WEIGH_DIALOGUE = 'What does this result tell you?';
export const INACTIVITY_DIALOGUE = 'Would you like to reconsider your approach?';
export const GUIDANCE_DIALOGUE = 'What are the possible outcomes of a single weighing?';
export const SUBMIT_PROMPT_DIALOGUE = 'Which coin do you believe is lighter?';

export const FEEDBACK_OPTIMAL =
  'Excellent. You identified the lighter coin using an optimal strategy.';
export const FEEDBACK_EXTRA =
  'Your answer is correct. Now consider whether you could reduce the number of comparisons.';
export const FEEDBACK_INCORRECT =
  "Not quite. Let's review the information obtained from your comparisons.";
