import interviewSceneCode from '../../lab 0/human-interviewer-and-balance-scale/interviewer-and-balance-scale-scene.ts?raw';
import interviewTexturesCode from '../../lab 0/human-interviewer-and-balance-scale/room-and-coin-textures.ts?raw';
import motionVehicleCode from '../../lab 0/animations/motion-cars-train-and-boat.ts?raw';
import clockAngularCode from '../../lab 0/animations/clock-angle-and-overlap.ts?raw';
import workConstructionCode from '../../lab 0/animations/work-construction-and-bricks.ts?raw';
import liquidFlowCode from '../../lab 0/animations/liquid-tank-and-mixture-flow.ts?raw';
import financialGrowthCode from '../../lab 0/animations/financial-interest-and-discount.ts?raw';
import quantityRatioCode from '../../lab 0/animations/quantity-ratio-and-factory.ts?raw';
import probabilitySelectionCode from '../../lab 0/animations/probability-jar-dice-and-chairs.ts?raw';
import timelineAgeCode from '../../lab 0/animations/timeline-age-comparison.ts?raw';
import valueRedistributionCode from '../../lab 0/animations/value-redistribution-and-averages.ts?raw';
import sharedLabelsCode from '../../lab 0/shared/labels-characters-clock-dial-and-dice.ts?raw';
import sharedStageCode from '../../lab 0/shared/aptitude-stage-controller.ts?raw';
import characterBuilderCode from '../characters/builder.ts?raw';
import characterAnimatorCode from '../characters/animator.ts?raw';
import characterPropsCode from '../characters/props.ts?raw';

export interface Lab0Item {
  id: string;
  title: string;
  group: string;
  accentHex: string;
  description: string;
  filePath: string;
  code: string;
  preview:
    | { kind: 'interview' }
    | { kind: 'characters' }
    | { kind: 'question'; questionId: string };
}

export const LAB_0_ITEMS: Lab0Item[] = [
  {
    id: 'lab0-modular-characters',
    title: '3D Characters & Workyard',
    group: 'Pure-Code 3D',
    accentHex: '#F59E0B',
    description:
      'All 8 articulated 3D characters, 13 pure-code actions (walk, run, carry bricks, push wheelbarrow, lay bricks, shovel, sit, think, present, tablet, wave), autonomous workyard, and all modular construction props. Click the floor or use WASD/Arrows to move.',
    filePath: 'src/characters/builder.ts',
    code: characterBuilderCode,
    preview: { kind: 'characters' },
  },
  {
    id: 'lab0-character-animator',
    title: 'Code-Driven Motion Solver',
    group: 'Pure-Code 3D',
    accentHex: '#38BDF8',
    description:
      'Pure-code procedural joint kinematics solver driving breathing, blinking, gait cycles, lifting, brick-laying, shoveling, sitting, thinking, and floor navigation.',
    filePath: 'src/characters/animator.ts',
    code: characterAnimatorCode,
    preview: { kind: 'characters' },
  },
  {
    id: 'lab0-construction-props',
    title: 'Modular Construction Props',
    group: 'Pure-Code 3D',
    accentHex: '#D97706',
    description:
      'Brick wall, wooden pallet, cement bags, rolling wheelbarrow, steel bucket, traffic cone, scaffolding, concrete building frame with rebar, sand pile, and chart board.',
    filePath: 'src/characters/props.ts',
    code: characterPropsCode,
    preview: { kind: 'characters' },
  },
  {
    id: 'lab0-human-interviewer',
    title: 'Human Interviewer & Scale',
    group: 'Human',
    accentHex: '#F59E0B',
    description:
      'Animated stickman interviewer (breathing, blinking, speaking, gesturing, glasses, headphones, vest), ornate brass balance scale with 3D chain links, and 9 golden coins.',
    filePath: 'lab 0/human-interviewer-and-balance-scale/interviewer-and-balance-scale-scene.ts',
    code: interviewSceneCode,
    preview: { kind: 'interview' },
  },
  {
    id: 'lab0-room-textures',
    title: 'Room, City & Coin Textures',
    group: 'Human',
    accentHex: '#F59E0B',
    description:
      'Procedural PBR textures for gold coins 1–9, walnut desk, city skyline, blueprint panel, leather chair, books, and contact shadows.',
    filePath: 'lab 0/human-interviewer-and-balance-scale/room-and-coin-textures.ts',
    code: interviewTexturesCode,
    preview: { kind: 'interview' },
  },
  {
    id: 'lab0-workers-wall',
    title: 'Workers A & B Brick Wall',
    group: 'Human',
    accentHex: '#D97706',
    description:
      'Mini human construction workers building a brick wall grid with scaffolding and animated progress.',
    filePath: 'lab 0/animations/work-construction-and-bricks.ts',
    code: workConstructionCode,
    preview: { kind: 'question', questionId: 'q1-work-together' },
  },
  {
    id: 'lab0-worker-leaves',
    title: 'Worker Departure Scene',
    group: 'Human',
    accentHex: '#D97706',
    description:
      'Worker A steps away mid-project while Worker B finishes the remaining brick wall layers.',
    filePath: 'lab 0/animations/work-construction-and-bricks.ts',
    code: workConstructionCode,
    preview: { kind: 'question', questionId: 'q2-work-leaves' },
  },
  {
    id: 'lab0-train-pole',
    title: 'Train Crossing Pole',
    group: 'Train & Vehicles',
    accentHex: '#DC2626',
    description:
      'Articulated 3D locomotive, coach, and tail car crossing a trackside signal pole.',
    filePath: 'lab 0/animations/motion-cars-train-and-boat.ts',
    code: motionVehicleCode,
    preview: { kind: 'question', questionId: 'q7-train-pole' },
  },
  {
    id: 'lab0-train-platform',
    title: 'Train Crossing Platform',
    group: 'Train & Vehicles',
    accentHex: '#DC2626',
    description:
      'Articulated 3D train traveling from front entry to full rear clearance across a station platform.',
    filePath: 'lab 0/animations/motion-cars-train-and-boat.ts',
    code: motionVehicleCode,
    preview: { kind: 'question', questionId: 'q8-train-platform' },
  },
  {
    id: 'lab0-highway-car',
    title: 'Single Highway Car',
    group: 'Train & Vehicles',
    accentHex: '#2563EB',
    description:
      'Road diorama showing a single car traveling between distance markers.',
    filePath: 'lab 0/animations/motion-cars-train-and-boat.ts',
    code: motionVehicleCode,
    preview: { kind: 'question', questionId: 'q5-car-journey' },
  },
  {
    id: 'lab0-highway-cars',
    title: 'Two Cars Meeting',
    group: 'Train & Vehicles',
    accentHex: '#2563EB',
    description:
      'Dual-lane road diorama showing two cars approaching each other and meeting at relative speed.',
    filePath: 'lab 0/animations/motion-cars-train-and-boat.ts',
    code: motionVehicleCode,
    preview: { kind: 'question', questionId: 'q6-two-cars-meet' },
  },
  {
    id: 'lab0-boat-river',
    title: 'Wooden Boat & River',
    group: 'Train & Vehicles',
    accentHex: '#0369A1',
    description:
      'Flowing river surface with animated wooden boat illustrating upstream resistance and downstream boost.',
    filePath: 'lab 0/animations/motion-cars-train-and-boat.ts',
    code: motionVehicleCode,
    preview: { kind: 'question', questionId: 'q18-boat-roundtrip' },
  },
  {
    id: 'lab0-clock-angle',
    title: 'Clock Angle Wedge (3:30)',
    group: 'Clock',
    accentHex: '#B45309',
    description:
      'Mechanical 3D clock with hour/minute hands and a live shaded angle wedge between hands.',
    filePath: 'lab 0/animations/clock-angle-and-overlap.ts',
    code: clockAngularCode,
    preview: { kind: 'question', questionId: 'q23-clock-angle' },
  },
  {
    id: 'lab0-clock-overlap',
    title: 'Clock Hands Overlap',
    group: 'Clock',
    accentHex: '#B45309',
    description:
      'Synchronized hour and minute hand sweep showing the exact coincidence point past 2:00.',
    filePath: 'lab 0/animations/clock-angle-and-overlap.ts',
    code: clockAngularCode,
    preview: { kind: 'question', questionId: 'q24-clock-coincide' },
  },
  {
    id: 'lab0-liquid-pipes',
    title: 'Inlet Pipes Filling Tank',
    group: 'Liquid',
    accentHex: '#0284C7',
    description:
      'Transparent acrylic tank with dual inlet pipes, droplets, and rising water level.',
    filePath: 'lab 0/animations/liquid-tank-and-mixture-flow.ts',
    code: liquidFlowCode,
    preview: { kind: 'question', questionId: 'q3-pipes-fill' },
  },
  {
    id: 'lab0-liquid-tank',
    title: 'Inlet & Leak Drain Tank',
    group: 'Liquid',
    accentHex: '#0284C7',
    description:
      'Transparent acrylic tank with inlet and bottom leak outlet pipes fighting over liquid level.',
    filePath: 'lab 0/animations/liquid-tank-and-mixture-flow.ts',
    code: liquidFlowCode,
    preview: { kind: 'question', questionId: 'q4-pipe-leak' },
  },
  {
    id: 'lab0-liquid-mixture',
    title: 'Milk & Water Mixture',
    group: 'Liquid',
    accentHex: '#0891B2',
    description:
      'Stratified composition layers demonstrating milk share and constant-solute dilution.',
    filePath: 'lab 0/animations/liquid-tank-and-mixture-flow.ts',
    code: liquidFlowCode,
    preview: { kind: 'question', questionId: 'q16-dilution-water' },
  },
  {
    id: 'lab0-finance-si',
    title: 'Simple Interest Stacks',
    group: 'Finance',
    accentHex: '#059669',
    description:
      'Linear year-by-year principal and simple interest stacks.',
    filePath: 'lab 0/animations/financial-interest-and-discount.ts',
    code: financialGrowthCode,
    preview: { kind: 'question', questionId: 'q9-simple-interest' },
  },
  {
    id: 'lab0-finance-si-ci',
    title: 'Compound Interest Stacks',
    group: 'Finance',
    accentHex: '#059669',
    description:
      'Year-by-year compounding coin and bar stacks comparing simple vs compound growth.',
    filePath: 'lab 0/animations/financial-interest-and-discount.ts',
    code: financialGrowthCode,
    preview: { kind: 'question', questionId: 'q10-compound-interest' },
  },
  {
    id: 'lab0-finance-trade',
    title: 'Trade Humans (Profit)',
    group: 'Finance',
    accentHex: '#0D9488',
    description:
      'Supplier, shopkeeper, and customer 3D human figures exchanging goods and pricing tags.',
    filePath: 'lab 0/animations/financial-interest-and-discount.ts',
    code: financialGrowthCode,
    preview: { kind: 'question', questionId: 'q11-profit-percent' },
  },
  {
    id: 'lab0-finance-discount',
    title: 'Successive Discount Stacks',
    group: 'Finance',
    accentHex: '#0D9488',
    description:
      'Two-stage price markdown visualization reducing the tagged block step by step.',
    filePath: 'lab 0/animations/financial-interest-and-discount.ts',
    code: financialGrowthCode,
    preview: { kind: 'question', questionId: 'q12-successive-discount' },
  },
  {
    id: 'lab0-ratio-bundles',
    title: 'Gold Bundles & Trays',
    group: 'Factory & Ratio',
    accentHex: '#CA8A04',
    description:
      'Seven golden bundles distributed across trays A and B in exact ratio.',
    filePath: 'lab 0/animations/quantity-ratio-and-factory.ts',
    code: quantityRatioCode,
    preview: { kind: 'question', questionId: 'q13-ratio-divide' },
  },
  {
    id: 'lab0-factory-ratio',
    title: 'Factory & Conveyor Crates',
    group: 'Factory & Ratio',
    accentHex: '#CA8A04',
    description:
      'Miniature factory with pulsing machines and moving conveyor crates scaled by output ratio.',
    filePath: 'lab 0/animations/quantity-ratio-and-factory.ts',
    code: quantityRatioCode,
    preview: { kind: 'question', questionId: 'q14-machines-production' },
  },
  {
    id: 'lab0-prob-jar',
    title: 'Glass Jar & Balls',
    group: 'Probability',
    accentHex: '#7C3AED',
    description:
      'Transparent glass jar holding colored red and blue probability balls.',
    filePath: 'lab 0/animations/probability-jar-dice-and-chairs.ts',
    code: probabilitySelectionCode,
    preview: { kind: 'question', questionId: 'q19-bag-balls' },
  },
  {
    id: 'lab0-prob-dice',
    title: '3D Dice & 6×6 Matrix',
    group: 'Probability',
    accentHex: '#7C3AED',
    description:
      'Two tumbling 3D dice paired with a 6×6 outcome board highlighting matching sum pairs.',
    filePath: 'lab 0/animations/probability-jar-dice-and-chairs.ts',
    code: probabilitySelectionCode,
    preview: { kind: 'question', questionId: 'q20-two-dice' },
  },
  {
    id: 'lab0-prob-chairs',
    title: 'Chairs & Human Ordering',
    group: 'Probability',
    accentHex: '#9333EA',
    description:
      '3D human figures seated and permuting across chairs to visualize ordered arrangements.',
    filePath: 'lab 0/animations/probability-jar-dice-and-chairs.ts',
    code: probabilitySelectionCode,
    preview: { kind: 'question', questionId: 'q21-seating-perm' },
  },
  {
    id: 'lab0-prob-pairs',
    title: 'Human Pair Combinations',
    group: 'Probability',
    accentHex: '#9333EA',
    description:
      'Group of 3D human figures connected by highlighting arcs to show unique unordered pairs.',
    filePath: 'lab 0/animations/probability-jar-dice-and-chairs.ts',
    code: probabilitySelectionCode,
    preview: { kind: 'question', questionId: 'q22-pair-combination' },
  },
  {
    id: 'lab0-age-timelines',
    title: 'Father & Son Timelines',
    group: 'Ages',
    accentHex: '#BE185D',
    description:
      'Mini human figures with parallel timeline bars growing across years.',
    filePath: 'lab 0/animations/timeline-age-comparison.ts',
    code: timelineAgeCode,
    preview: { kind: 'question', questionId: 'q27-father-son' },
  },
  {
    id: 'lab0-age-ratio',
    title: 'Ratio Age Unit Bars',
    group: 'Ages',
    accentHex: '#BE185D',
    description:
      'Proportional age ratio unit blocks alongside miniature human figures.',
    filePath: 'lab 0/animations/timeline-age-comparison.ts',
    code: timelineAgeCode,
    preview: { kind: 'question', questionId: 'q28-ages-ratio' },
  },
  {
    id: 'lab0-avg-towers',
    title: 'Average Score Towers',
    group: 'Averages',
    accentHex: '#4F46E5',
    description:
      'Six score towers smoothly redistributing height until every column levels to the mean.',
    filePath: 'lab 0/animations/value-redistribution-and-averages.ts',
    code: valueRedistributionCode,
    preview: { kind: 'question', questionId: 'q25-avg-add-student' },
  },
  {
    id: 'lab0-avg-blocks',
    title: 'Block Removal & Mean',
    group: 'Averages',
    accentHex: '#4F46E5',
    description:
      'Eight blocks removing one value and redistributing height across the remaining seven.',
    filePath: 'lab 0/animations/value-redistribution-and-averages.ts',
    code: valueRedistributionCode,
    preview: { kind: 'question', questionId: 'q26-avg-remove' },
  },
  {
    id: 'lab0-pct-salary',
    title: 'Salary Raise Stack',
    group: 'Finance',
    accentHex: '#15803D',
    description:
      'Base salary stack topped with its percentage increase layer.',
    filePath: 'lab 0/animations/financial-interest-and-discount.ts',
    code: financialGrowthCode,
    preview: { kind: 'question', questionId: 'q29-salary-increase' },
  },
  {
    id: 'lab0-pct-paradox',
    title: '100 → 120 → 96 Shift',
    group: 'Finance',
    accentHex: '#15803D',
    description:
      'Successive +20% then −20% bar stack visualizing why the result drops to 96.',
    filePath: 'lab 0/animations/financial-interest-and-discount.ts',
    code: financialGrowthCode,
    preview: { kind: 'question', questionId: 'q30-successive-pct' },
  },
  {
    id: 'lab0-shared-chars',
    title: 'Mini Human & Dial Helpers',
    group: 'Shared',
    accentHex: '#38BDF8',
    description:
      'Reusable 3D mini human builder, clock dial texture, die face texture, diorama base, and floating label sprites.',
    filePath: 'lab 0/shared/labels-characters-clock-dial-and-dice.ts',
    code: sharedLabelsCode,
    preview: { kind: 'question', questionId: 'q23-clock-angle' },
  },
  {
    id: 'lab0-shared-stage',
    title: '3D Stage Controller',
    group: 'Shared',
    accentHex: '#38BDF8',
    description:
      'Reusable Three.js WebGL host with lighting rig, OrbitControls, render quality presets, and disposal.',
    filePath: 'lab 0/shared/aptitude-stage-controller.ts',
    code: sharedStageCode,
    preview: { kind: 'question', questionId: 'q8-train-platform' },
  },
];
