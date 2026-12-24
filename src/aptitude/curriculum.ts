import { CURRICULUM_PART_1 } from './curriculumPart1';
import { CURRICULUM_PART_2 } from './curriculumPart2';
import { AptitudeQuestion, SimulationTheme, TopicCategory, TopicId } from './types';

export const TOPICS: TopicCategory[] = [
  {
    id: 'time-and-work',
    name: 'Time and Work',
    shortName: 'Time & Work',
    sceneFamily: 'work_construction',
    accentHex: '#D97706',
    backdropHex: '#E8ECF2',
    description: 'Daily work rates, LCM unit walls, and cooperative construction.',
  },
  {
    id: 'pipes-and-cisterns',
    name: 'Pipes and Cisterns',
    shortName: 'Pipes & Cisterns',
    sceneFamily: 'liquid_flow',
    accentHex: '#0284C7',
    backdropHex: '#E2EBF2',
    description: 'Inlet and outlet flow rates driving rising tank levels.',
  },
  {
    id: 'time-speed-distance',
    name: 'Time, Speed and Distance',
    shortName: 'Speed & Distance',
    sceneFamily: 'motion_vehicle',
    accentHex: '#2563EB',
    backdropHex: '#E6ECEF',
    description: 'Highway journeys, distance markers, and relative closing speed.',
  },
  {
    id: 'problems-on-trains',
    name: 'Problems on Trains',
    shortName: 'Trains',
    sceneFamily: 'motion_vehicle',
    accentHex: '#DC2626',
    backdropHex: '#E8EBEF',
    description: 'Unit conversion, train length, and full platform crossings.',
  },
  {
    id: 'simple-compound-interest',
    name: 'Simple and Compound Interest',
    shortName: 'SI & CI',
    sceneFamily: 'financial_growth',
    accentHex: '#059669',
    backdropHex: '#E5EDE9',
    description: 'Linear vs compounding capital stacks across years.',
  },
  {
    id: 'profit-loss-discount',
    name: 'Profit, Loss and Discount',
    shortName: 'Profit & Discount',
    sceneFamily: 'financial_growth',
    accentHex: '#0D9488',
    backdropHex: '#E7EFEA',
    description: 'Trade exchanges, profit margins, and successive price markdowns.',
  },
  {
    id: 'ratio-and-proportion',
    name: 'Ratio and Proportion',
    shortName: 'Ratio & Proportion',
    sceneFamily: 'quantity_ratio',
    accentHex: '#CA8A04',
    backdropHex: '#ECEAE3',
    description: 'Equal bundle partitioning and scaled factory production.',
  },
  {
    id: 'mixtures-and-alligation',
    name: 'Mixtures and Alligation',
    shortName: 'Mixtures',
    sceneFamily: 'liquid_flow',
    accentHex: '#0891B2',
    backdropHex: '#E3EEF1',
    description: 'Pouring vessels, composition shares, and constant-solute dilution.',
  },
  {
    id: 'boats-and-streams',
    name: 'Boats and Streams',
    shortName: 'Boats & Streams',
    sceneFamily: 'motion_vehicle',
    accentHex: '#0369A1',
    backdropHex: '#DFEAF2',
    description: 'Upstream resistance and downstream river current boosts.',
  },
  {
    id: 'probability',
    name: 'Probability',
    shortName: 'Probability',
    sceneFamily: 'probability_selection',
    accentHex: '#7C3AED',
    backdropHex: '#EAE7F0',
    description: 'Sample spaces, favorable outcomes, and 6×6 dice matrices.',
  },
  {
    id: 'permutations-combinations',
    name: 'Permutations and Combinations',
    shortName: 'P & C',
    sceneFamily: 'probability_selection',
    accentHex: '#9333EA',
    backdropHex: '#ECE8F1',
    description: 'Ordered chair arrangements vs unordered group selections.',
  },
  {
    id: 'clocks',
    name: 'Clocks',
    shortName: 'Clocks',
    sceneFamily: 'clock_angular',
    accentHex: '#B45309',
    backdropHex: '#EDEAE2',
    description: 'Relative angular speeds, hand positions, and exact overlaps.',
  },
  {
    id: 'averages',
    name: 'Averages',
    shortName: 'Averages',
    sceneFamily: 'value_redistribution',
    accentHex: '#4F46E5',
    backdropHex: '#E6E8F2',
    description: 'Pooling totals and leveling towers to visualize the mean.',
  },
  {
    id: 'ages',
    name: 'Ages',
    shortName: 'Ages',
    sceneFamily: 'timeline_age',
    accentHex: '#BE185D',
    backdropHex: '#EFE7EC',
    description: 'Parallel character timelines and proportional age bars.',
  },
  {
    id: 'percentages',
    name: 'Percentages',
    shortName: 'Percentages',
    sceneFamily: 'financial_growth',
    accentHex: '#15803D',
    backdropHex: '#E5EFE8',
    description: 'Segmented salary stacks and asymmetric up/down shifts.',
  },
];

export const QUESTIONS: AptitudeQuestion[] = [
  ...CURRICULUM_PART_1,
  ...CURRICULUM_PART_2,
];

export const TOPIC_MAP: Record<TopicId, TopicCategory> = TOPICS.reduce(
  (acc, topic) => {
    acc[topic.id] = topic;
    return acc;
  },
  {} as Record<TopicId, TopicCategory>,
);

export function getThemeForTopic(topicId: TopicId): SimulationTheme {
  const t = TOPIC_MAP[topicId];
  return {
    backgroundHex: t.backdropHex,
    fogHex: t.backdropHex,
    keyColor: '#FFF7E8',
    keyIntensity: 2.05,
    hemiSky: '#F0F6FF',
    hemiGround: '#C8BFA8',
    hemiIntensity: 1.0,
    accentHex: t.accentHex,
  };
}

export function getQuestionsByTopic(topicId: TopicId): AptitudeQuestion[] {
  return QUESTIONS.filter((q) => q.topicId === topicId);
}
