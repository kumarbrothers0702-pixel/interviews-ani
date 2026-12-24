import { SceneFamily } from '../types';
import { createClockAngularEngine } from './clockAngular';
import { createFinancialGrowthEngine } from './financialGrowth';
import { createLiquidFlowEngine } from './liquidFlow';
import { createMotionVehicleEngine } from './motionVehicle';
import { createProbabilitySelectionEngine } from './probabilitySelection';
import { createQuantityRatioEngine } from './quantityRatio';
import { createTimelineAgeEngine } from './timelineAge';
import { EngineFactory } from './types';
import { createValueRedistributionEngine } from './valueRedistribution';
import { createWorkConstructionEngine } from './workConstruction';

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

export type { SimulationEngineInstance } from './types';
