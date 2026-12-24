import {
  ALL_COINS,
  CoinId,
  CoinLocation,
  FEEDBACK_EXTRA,
  FEEDBACK_INCORRECT,
  FEEDBACK_OPTIMAL,
  InterviewAssessment,
  LIGHTER_COIN_WEIGHT,
  MINIMUM_WEIGHINGS,
  NORMAL_COIN_WEIGHT,
  OptimalWalkthroughStep,
  ScaleOutcome,
  WeighingRecord,
} from './types';

export function createInitialCoinLocations(): Record<CoinId, CoinLocation> {
  return {
    1: 'table',
    2: 'table',
    3: 'table',
    4: 'table',
    5: 'table',
    6: 'table',
    7: 'table',
    8: 'table',
    9: 'table',
  };
}

export function pickRandomLighterCoin(): CoinId {
  const index = Math.floor(Math.random() * ALL_COINS.length);
  return ALL_COINS[index];
}

export function getCoinsAtLocation(
  locations: Record<CoinId, CoinLocation>,
  location: CoinLocation,
): CoinId[] {
  return ALL_COINS.filter((coin) => locations[coin] === location);
}

export function comparePansForHypotheticalLighter(
  leftCoins: readonly CoinId[],
  rightCoins: readonly CoinId[],
  lighterCoin: CoinId,
): ScaleOutcome {
  let leftWeight = 0;
  for (const coin of leftCoins) {
    leftWeight += coin === lighterCoin ? LIGHTER_COIN_WEIGHT : NORMAL_COIN_WEIGHT;
  }

  let rightWeight = 0;
  for (const coin of rightCoins) {
    rightWeight += coin === lighterCoin ? LIGHTER_COIN_WEIGHT : NORMAL_COIN_WEIGHT;
  }

  if (leftWeight < rightWeight) return 'left_lighter';
  if (rightWeight < leftWeight) return 'right_lighter';
  return 'balanced';
}

export function formatOutcomeLabel(outcome: ScaleOutcome): string {
  if (outcome === 'left_lighter') return 'Left pan is lighter.';
  if (outcome === 'right_lighter') return 'Right pan is lighter.';
  return 'Both pans are balanced.';
}

export function formatOutcomeShort(outcome: ScaleOutcome): string {
  if (outcome === 'left_lighter') return 'Left lighter';
  if (outcome === 'right_lighter') return 'Right lighter';
  return 'Balanced';
}

export function validateWeighing(
  leftCoins: readonly CoinId[],
  rightCoins: readonly CoinId[],
): { valid: true } | { valid: false; reason: string } {
  if (leftCoins.length === 0 && rightCoins.length === 0) {
    return { valid: false, reason: 'Place coins on both pans before weighing.' };
  }
  if (leftCoins.length === 0 || rightCoins.length === 0) {
    return { valid: false, reason: 'Both pans need at least one coin for a comparison.' };
  }

  const seen = new Set<CoinId>();
  for (const coin of leftCoins) {
    if (seen.has(coin)) {
      return { valid: false, reason: 'Duplicate coin detected on the scale.' };
    }
    seen.add(coin);
  }
  for (const coin of rightCoins) {
    if (seen.has(coin)) {
      return { valid: false, reason: 'A coin cannot sit on both pans simultaneously.' };
    }
    seen.add(coin);
  }

  return { valid: true };
}

/**
 * Pure suspect-elimination solver that tracks which coins remain logically consistent
 * with all observed comparisons. Kept strictly internal during the interview.
 */
export function computeRemainingSuspects(history: readonly WeighingRecord[]): Set<CoinId> {
  const suspects = new Set<CoinId>(ALL_COINS);

  for (const record of history) {
    for (const candidate of Array.from(suspects)) {
      const expected = comparePansForHypotheticalLighter(
        record.leftCoins,
        record.rightCoins,
        candidate,
      );
      if (expected !== record.outcome) {
        suspects.delete(candidate);
      }
    }
  }

  return suspects;
}

export function evaluateInterviewSubmission(params: {
  selectedCoin: CoinId;
  actualLighterCoin: CoinId;
  predictedWeighings: number;
  history: readonly WeighingRecord[];
  elapsedSeconds: number;
  reasoning: string;
}): InterviewAssessment {
  const {
    selectedCoin,
    actualLighterCoin,
    predictedWeighings,
    history,
    elapsedSeconds,
    reasoning,
  } = params;

  const suspects = computeRemainingSuspects(history);
  const isCorrect = selectedCoin === actualLighterCoin;
  const uniquelyEstablished = suspects.size === 1 && suspects.has(selectedCoin);
  const actualWeighings = history.length;
  const exceededPrediction = actualWeighings > predictedWeighings;
  const isOptimalStrategy = isCorrect && uniquelyEstablished && actualWeighings <= MINIMUM_WEIGHINGS;

  let classification: InterviewAssessment['classification'];
  let feedbackLine: string;

  if (!isCorrect) {
    classification = 'incorrect';
    feedbackLine = FEEDBACK_INCORRECT;
  } else if (isOptimalStrategy) {
    classification = 'optimal';
    feedbackLine = FEEDBACK_OPTIMAL;
  } else if (!uniquelyEstablished) {
    classification = 'lucky_guess';
    feedbackLine = FEEDBACK_EXTRA;
  } else {
    classification = 'correct_extra';
    feedbackLine = FEEDBACK_EXTRA;
  }

  return {
    selectedCoin,
    actualLighterCoin,
    isCorrect,
    predictedWeighings,
    actualWeighings,
    minimumWeighings: MINIMUM_WEIGHINGS,
    exceededPrediction,
    elapsedSeconds,
    uniquelyEstablished,
    isOptimalStrategy,
    remainingSuspectCount: suspects.size,
    reasoning: reasoning.trim(),
    feedbackLine,
    classification,
  };
}

export function buildOptimalWalkthrough(actualLighterCoin: CoinId): OptimalWalkthroughStep[] {
  const groupA: CoinId[] = [1, 2, 3];
  const groupB: CoinId[] = [4, 5, 6];
  const groupC: CoinId[] = [7, 8, 9];

  const firstOutcome = comparePansForHypotheticalLighter(groupA, groupB, actualLighterCoin);
  const suspectGroup =
    firstOutcome === 'left_lighter' ? groupA : firstOutcome === 'right_lighter' ? groupB : groupC;

  const secondLeft: CoinId[] = [suspectGroup[0]];
  const secondRight: CoinId[] = [suspectGroup[1]];
  const secondUnweighed: CoinId[] = [suspectGroup[2]];
  const secondOutcome = comparePansForHypotheticalLighter(
    secondLeft,
    secondRight,
    actualLighterCoin,
  );

  const firstExplanation =
    firstOutcome === 'left_lighter'
      ? `Group {1, 2, 3} rises, so the lighter coin must be inside {1, 2, 3}. The other six coins are ruled out in one step.`
      : firstOutcome === 'right_lighter'
        ? `Group {4, 5, 6} rises, so the lighter coin must be inside {4, 5, 6}. The other six coins are ruled out in one step.`
        : `Both pans balance, proving coins 1–6 have equal normal weight. The lighter coin must be inside the unweighed group {7, 8, 9}.`;

  const secondExplanation =
    secondOutcome === 'left_lighter'
      ? `Coin ${suspectGroup[0]} is lighter than Coin ${suspectGroup[1]}, uniquely identifying Coin ${actualLighterCoin} in just 2 weighings.`
      : secondOutcome === 'right_lighter'
        ? `Coin ${suspectGroup[1]} is lighter than Coin ${suspectGroup[0]}, uniquely identifying Coin ${actualLighterCoin} in just 2 weighings.`
        : `Coins ${suspectGroup[0]} and ${suspectGroup[1]} balance, leaving Coin ${suspectGroup[2]} as the uniquely identified lighter coin in just 2 weighings.`;

  return [
    {
      step: 1,
      title: 'Split into three groups of three',
      leftCoins: groupA,
      rightCoins: groupB,
      unweighedCoins: groupC,
      outcome: firstOutcome,
      outcomeLabel: formatOutcomeShort(firstOutcome),
      explanation: firstExplanation,
    },
    {
      step: 2,
      title: `Weigh two coins from {${suspectGroup.join(', ')}}`,
      leftCoins: secondLeft,
      rightCoins: secondRight,
      unweighedCoins: secondUnweighed,
      outcome: secondOutcome,
      outcomeLabel: formatOutcomeShort(secondOutcome),
      explanation: secondExplanation,
    },
  ];
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCoinList(coins: readonly CoinId[]): string {
  if (coins.length === 0) return 'Empty';
  return coins.length === 1 ? `Coin ${coins[0]}` : `Coins ${coins.join(', ')}`;
}

/**
 * Self-contained class encapsulating one isolated interview session
 * with an immutable hidden lighter coin.
 */
export class NineCoinsSessionEngine {
  public readonly lighterCoin: CoinId;

  constructor(fixedLighterCoin?: CoinId) {
    this.lighterCoin = fixedLighterCoin ?? pickRandomLighterCoin();
  }

  public performWeighing(
    leftCoins: readonly CoinId[],
    rightCoins: readonly CoinId[],
    historyIndex: number,
    timestampSec: number,
  ): { ok: true; record: WeighingRecord } | { ok: false; reason: string } {
    const check = validateWeighing(leftCoins, rightCoins);
    if (!check.valid) {
      return { ok: false, reason: check.reason };
    }

    const sortedLeft = [...leftCoins].sort((a, b) => a - b);
    const sortedRight = [...rightCoins].sort((a, b) => a - b);
    const outcome = comparePansForHypotheticalLighter(sortedLeft, sortedRight, this.lighterCoin);

    return {
      ok: true,
      record: {
        index: historyIndex,
        leftCoins: sortedLeft,
        rightCoins: sortedRight,
        outcome,
        timestampSec,
      },
    };
  }

  public evaluate(params: {
    selectedCoin: CoinId;
    predictedWeighings: number;
    history: readonly WeighingRecord[];
    elapsedSeconds: number;
    reasoning: string;
  }): InterviewAssessment {
    return evaluateInterviewSubmission({
      ...params,
      actualLighterCoin: this.lighterCoin,
    });
  }

  public getOptimalWalkthrough(): OptimalWalkthroughStep[] {
    return buildOptimalWalkthrough(this.lighterCoin);
  }
}
