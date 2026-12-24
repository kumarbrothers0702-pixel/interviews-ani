import * as THREE from 'three';

export const ASSET_PALETTE = {
  workerOrange: '#E8630A',
  workerBlue: '#1D4ED8',
  hardHatYellow: '#F59E0B',
  skinLight: '#F4D1AE',
  skinWarm: '#EAB996',
  skinSoft: '#F3D2B2',
  skinTan: '#F0CBA6',
  skinPeach: '#F1CCB0',
  pantsDark: '#1F2937',
  pantsKhaki: '#6B5B45',
  beltLeather: '#5C3114',
  vestReflect: '#F1F5F9',
  vestNeon: '#FDE047',
  gloveDark: '#262B33',
  bootBrown: '#4A2B16',
  burgundy: '#7C1D35',
  hoodieBlue: '#2563EB',
  hoodiePurple: '#6D28D9',
  hoodieGreen: '#15803D',
  metalLight: '#CBD5E1',
  metalDark: '#334155',
  woodPallet: '#A66C2E',
  brickTerracotta: '#B84321',
  cementBag: '#7E8A9A',
  coneOrange: '#EA580C',
} as const;

export type CharacterPresetId =
  | 'worker-orange'
  | 'worker-blue'
  | 'interviewer'
  | 'father'
  | 'son'
  | 'student-blue'
  | 'student-purple'
  | 'student-green';

export type CharacterAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'carry_brick'
  | 'carry_heavy'
  | 'push_wheelbarrow'
  | 'lay_bricks'
  | 'shovel'
  | 'sit'
  | 'think'
  | 'present'
  | 'tablet'
  | 'wave';

export interface CharacterPresetInfo {
  id: CharacterPresetId;
  label: string;
  role: string;
  accentHex: string;
  skinHex: string;
  defaultAction: CharacterAction;
}

export const CHARACTER_PRESETS: CharacterPresetInfo[] = [
  {
    id: 'worker-orange',
    label: 'Worker A',
    role: 'Mason (Orange)',
    accentHex: ASSET_PALETTE.workerOrange,
    skinHex: ASSET_PALETTE.skinLight,
    defaultAction: 'carry_brick',
  },
  {
    id: 'worker-blue',
    label: 'Worker B',
    role: 'Builder (Blue)',
    accentHex: ASSET_PALETTE.workerBlue,
    skinHex: ASSET_PALETTE.skinWarm,
    defaultAction: 'lay_bricks',
  },
  {
    id: 'interviewer',
    label: 'Interviewer',
    role: 'Patternify Host',
    accentHex: '#38BDF8',
    skinHex: ASSET_PALETTE.skinSoft,
    defaultAction: 'present',
  },
  {
    id: 'father',
    label: 'Father',
    role: 'Parent Figure',
    accentHex: ASSET_PALETTE.burgundy,
    skinHex: ASSET_PALETTE.skinTan,
    defaultAction: 'idle',
  },
  {
    id: 'son',
    label: 'Son',
    role: 'Young Boy',
    accentHex: ASSET_PALETTE.workerBlue,
    skinHex: ASSET_PALETTE.skinSoft,
    defaultAction: 'walk',
  },
  {
    id: 'student-blue',
    label: 'Student A',
    role: 'Blue Hoodie',
    accentHex: ASSET_PALETTE.hoodieBlue,
    skinHex: ASSET_PALETTE.skinLight,
    defaultAction: 'carry_heavy',
  },
  {
    id: 'student-purple',
    label: 'Student B',
    role: 'Purple Hoodie',
    accentHex: ASSET_PALETTE.hoodiePurple,
    skinHex: ASSET_PALETTE.skinPeach,
    defaultAction: 'think',
  },
  {
    id: 'student-green',
    label: 'Student C',
    role: 'Green Hoodie',
    accentHex: ASSET_PALETTE.hoodieGreen,
    skinHex: ASSET_PALETTE.skinWarm,
    defaultAction: 'walk',
  },
];

export interface ActionOption {
  id: CharacterAction;
  label: string;
  shortDesc: string;
}

export const CHARACTER_ACTIONS: ActionOption[] = [
  { id: 'idle', label: 'Idle', shortDesc: 'Breathing & blinking stance' },
  { id: 'walk', label: 'Walk', shortDesc: 'Natural gait with arm swing' },
  { id: 'run', label: 'Run', shortDesc: 'Forward lean sprint cycle' },
  { id: 'carry_brick', label: 'Carry Brick', shortDesc: 'Carries bricks in both hands' },
  { id: 'carry_heavy', label: 'Carry Box', shortDesc: 'Lifts a heavy crate/box' },
  { id: 'push_wheelbarrow', label: 'Wheelbarrow', shortDesc: 'Pushes rolling wheelbarrow' },
  { id: 'lay_bricks', label: 'Lay Bricks', shortDesc: 'Builds wall with trowel motion' },
  { id: 'shovel', label: 'Shovel', shortDesc: 'Scoops and digs sand pile' },
  { id: 'sit', label: 'Sit', shortDesc: 'Seated rest on crate' },
  { id: 'think', label: 'Think', shortDesc: 'Hand on chin + idea bulb' },
  { id: 'present', label: 'Present', shortDesc: 'Gestures at chart board' },
  { id: 'tablet', label: 'Tablet', shortDesc: 'Inspects and taps tablet' },
  { id: 'wave', label: 'Wave', shortDesc: 'Friendly raised-hand greeting' },
];

export interface CharacterJoints {
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  mouth: THREE.Mesh;
}

export interface CharacterAttachedProps {
  carriedBrick: THREE.Object3D;
  carriedBox: THREE.Object3D;
  trowel: THREE.Object3D;
  shovel: THREE.Object3D;
  tablet: THREE.Object3D;
  thinkBulb: THREE.Object3D;
}

export interface ModularCharacterRig {
  presetId: CharacterPresetId;
  root: THREE.Group;
  joints: CharacterJoints;
  attached: CharacterAttachedProps;
  baseHipsY: number;
  currentAction: CharacterAction;
  blinkTimer: number;
  blinkPhase: number;
  dispose: () => void;
}
