import { SceneFamily } from '../shared/types';
import { createClockAngularEngine } from './clock-angle-and-overlap';
import { createFinancialGrowthEngine } from './financial-interest-and-discount';
import { createLiquidFlowEngine } from './liquid-tank-and-mixture-flow';
import { createMotionVehicleEngine } from './motion-cars-train-and-boat';
import { createProbabilitySelectionEngine } from './probability-jar-dice-and-chairs';
import { createQuantityRatioEngine } from './quantity-ratio-and-factory';
import { createTimelineAgeEngine } from './timeline-age-comparison';
import { EngineFactory } from '../shared/engine-types';
import { createValueRedistributionEngine } from './value-redistribution-and-averages';
import { createWorkConstructionEngine } from './work-construction-and-bricks';

export const ENGINE_REGISTRY: Record<SceneFamily, EngineFactory> = {
  work_construction: createWorkConstructionEngine,
  liquid_flow: createLiquidFlowEngine,
  motion_vehicle: createMotionVehicleEngine,
  financial_growth: createFinancialGrowthEngine,
  quantity_ratio: createQuantityRatioEngine,
  probability_selection: createProbabilitySelectionEngine,
  clock_angular: createClockAngularEngine,
  timeline_age: createTimelineAgeEngine,
  value_redistribution: createValueRedistributionEngine,
};

export type { SimulationEngineInstance } from '../shared/engine-types';
