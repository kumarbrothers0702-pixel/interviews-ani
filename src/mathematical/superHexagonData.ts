export type TrigVertexId = 'sin' | 'cos' | 'cot' | 'cosec' | 'sec' | 'tan';

export type HexagonRuleGroup =
  | 'intro'
  | 'quotient-cw'
  | 'quotient-ccw'
  | 'reciprocal'
  | 'product'
  | 'pythagorean'
  | 'bonus-opposite'
  | 'bonus-cofunction'
  | 'outro';

export type PresenterPose = 'wave' | 'point' | 'cheer' | 'idle';

export interface TrigVertexDef {
  id: TrigVertexId;
  label: string;
  angleDeg: number;
  x: number;
  y: number;
  value: (rad: number) => number;
}

export interface HexagonTriangleDef {
  id: string;
  name: string;
  vertices: [TrigVertexId | '1', TrigVertexId | '1', TrigVertexId | '1'];
  pathLabel: string;
  formula: string;
  lhs: (rad: number) => number;
  rhs: (rad: number) => number;
  lhsText: string;
  rhsText: string;
}

export interface HexagonStep {
  id: string;
  index: number; // 0..27 for core counter, >27 or 0 for intro/bonus
  isCoreIdentity: boolean;
  countedTotal: number;
  group: HexagonRuleGroup;
  kicker: string;
  headline: string;
  caption: string;
  formula: string;
  explanation: string;
  pose: PresenterPose;
  durationMs: number;
  /** Vertices highlighted on the hexagon (primary result first when applicable). */
  highlightVertices: (TrigVertexId | '1')[];
  /** Optional ordered arrow path drawn across the hexagon. */
  arrowPath?: (TrigVertexId | '1')[];
  /** Optional triangle index (0=top, 1=bottom-left, 2=bottom-right) to shade strongly. */
  activeTriangle?: number;
  /** Whether all 3 Pythagorean triangles show softly in background. */
  showAllTriangles?: boolean;
  /** Draw progress flags for the intro build-up animation. */
  showPerimeter?: boolean;
  showSpokes?: boolean;
  showVertices?: boolean;
  showCenter?: boolean;
  /** Numerical verification functions evaluated at angle theta (radians). */
  verify?: {
    lhsLabel: string;
    rhsLabel: string;
    lhs: (rad: number) => number;
    rhs: (rad: number) => number;
  };
}

export const HEX_CENTER = { x: 260, y: 215 };
export const HEX_RADIUS = 128;

const VERTEX_ORDER: { id: TrigVertexId; label: string; angleDeg: number }[] = [
  { id: 'sin', label: 'sin', angleDeg: -120 },
  { id: 'cos', label: 'cos', angleDeg: -60 },
  { id: 'cot', label: 'cot', angleDeg: 0 },
  { id: 'cosec', label: 'cosec', angleDeg: 60 },
  { id: 'sec', label: 'sec', angleDeg: 120 },
  { id: 'tan', label: 'tan', angleDeg: 180 },
];

export const HEX_VERTICES: TrigVertexDef[] = VERTEX_ORDER.map((v) => {
  const rad = (v.angleDeg * Math.PI) / 180;
  return {
    id: v.id,
    label: v.label,
    angleDeg: v.angleDeg,
    x: Math.round((HEX_CENTER.x + HEX_RADIUS * Math.cos(rad)) * 10) / 10,
    y: Math.round((HEX_CENTER.y + HEX_RADIUS * Math.sin(rad)) * 10) / 10,
    value: (t: number) => {
      switch (v.id) {
        case 'sin':
          return Math.sin(t);
        case 'cos':
          return Math.cos(t);
        case 'tan':
          return Math.tan(t);
        case 'cot':
          return Math.cos(t) / Math.sin(t);
        case 'sec':
          return 1 / Math.cos(t);
        case 'cosec':
          return 1 / Math.sin(t);
      }
    },
  };
});

export const HEX_VERTEX_MAP: Record<TrigVertexId, TrigVertexDef> = HEX_VERTICES.reduce(
  (acc, v) => {
    acc[v.id] = v;
    return acc;
  },
  {} as Record<TrigVertexId, TrigVertexDef>,
);

export function getNodePos(id: TrigVertexId | '1'): { x: number; y: number } {
  if (id === '1') return HEX_CENTER;
  const v = HEX_VERTEX_MAP[id];
  return { x: v.x, y: v.y };
}

export const HEX_TRIANGLES: HexagonTriangleDef[] = [
  {
    id: 'tri-top',
    name: 'Top Triangle',
    vertices: ['sin', 'cos', '1'],
    pathLabel: 'sin² + cos² = 1',
    formula: 'sin²θ + cos²θ = 1',
    lhsText: 'sin²θ + cos²θ',
    rhsText: '1',
    lhs: (t) => Math.sin(t) ** 2 + Math.cos(t) ** 2,
    rhs: () => 1,
  },
  {
    id: 'tri-left',
    name: 'Bottom-Left Triangle',
    vertices: ['tan', '1', 'sec'],
    pathLabel: 'tan² + 1 = sec²',
    formula: 'tan²θ + 1 = sec²θ',
    lhsText: 'tan²θ + 1',
    rhsText: 'sec²θ',
    lhs: (t) => Math.tan(t) ** 2 + 1,
    rhs: (t) => (1 / Math.cos(t)) ** 2,
  },
  {
    id: 'tri-right',
    name: 'Bottom-Right Triangle',
    vertices: ['1', 'cot', 'cosec'],
    pathLabel: '1 + cot² = cosec²',
    formula: '1 + cot²θ = cosec²θ',
    lhsText: '1 + cot²θ',
    rhsText: 'cosec²θ',
    lhs: (t) => 1 + (Math.cos(t) / Math.sin(t)) ** 2,
    rhs: (t) => (1 / Math.sin(t)) ** 2,
  },
];

function evalVertex(id: TrigVertexId, t: number): number {
  return HEX_VERTEX_MAP[id].value(t);
}

const cwQuotientSteps: HexagonStep[] = [0, 1, 2, 3, 4, 5].map((i, idx) => {
  const a = HEX_VERTICES[i];
  const b = HEX_VERTICES[(i + 1) % 6];
  const c = HEX_VERTICES[(i + 2) % 6];
  const count = idx + 1;
  return {
    id: `cw-${a.id}`,
    index: count,
    isCoreIdentity: true,
    countedTotal: count,
    group: 'quotient-cw',
    kicker: 'Rule 1 · Quotient (Clockwise)',
    headline: 'Go clockwise: A = B ÷ C',
    caption: `${a.label} = ${b.label} / ${c.label}`,
    formula: `${a.label} θ = ${b.label} θ / ${c.label} θ`,
    explanation: `Starting at ${a.label} and stepping clockwise, divide the next corner (${b.label}) by the one after it (${c.label}).`,
    pose: 'point',
    durationMs: 1850,
    highlightVertices: [a.id, b.id, c.id],
    arrowPath: [a.id, b.id, c.id],
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    verify: {
      lhsLabel: `${a.label} θ`,
      rhsLabel: `${b.label} θ / ${c.label} θ`,
      lhs: (t) => evalVertex(a.id, t),
      rhs: (t) => evalVertex(b.id, t) / evalVertex(c.id, t),
    },
  };
});

const ccwQuotientSteps: HexagonStep[] = [0, 5, 4, 3, 2, 1].map((i, idx) => {
  const a = HEX_VERTICES[i];
  const b = HEX_VERTICES[(i + 5) % 6];
  const c = HEX_VERTICES[(i + 4) % 6];
  const count = 6 + idx + 1;
  return {
    id: `ccw-${a.id}`,
    index: count,
    isCoreIdentity: true,
    countedTotal: count,
    group: 'quotient-ccw',
    kicker: 'Rule 1 · Quotient (Counter-Clockwise)',
    headline: 'Reverse it: A = B ÷ C',
    caption: `${a.label} = ${b.label} / ${c.label}`,
    formula: `${a.label} θ = ${b.label} θ / ${c.label} θ`,
    explanation: `Going counter-clockwise from ${a.label}, dividing ${b.label} by ${c.label} gives the exact same identity pattern.`,
    pose: 'point',
    durationMs: 1800,
    highlightVertices: [a.id, b.id, c.id],
    arrowPath: [a.id, b.id, c.id],
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    verify: {
      lhsLabel: `${a.label} θ`,
      rhsLabel: `${b.label} θ / ${c.label} θ`,
      lhs: (t) => evalVertex(a.id, t),
      rhs: (t) => evalVertex(b.id, t) / evalVertex(c.id, t),
    },
  };
});

const reciprocalPairs: [TrigVertexId, TrigVertexId][] = [
  ['sin', 'cosec'],
  ['cosec', 'sin'],
  ['cos', 'sec'],
  ['sec', 'cos'],
  ['tan', 'cot'],
  ['cot', 'tan'],
];

const reciprocalSteps: HexagonStep[] = reciprocalPairs.map(([a, b], idx) => {
  const count = 12 + idx + 1;
  return {
    id: `recip-${a}`,
    index: count,
    isCoreIdentity: true,
    countedTotal: count,
    group: 'reciprocal',
    kicker: 'Rule 2 · Reciprocal',
    headline: 'Cross straight through 1',
    caption: `${a} = 1 / ${b}`,
    formula: `${a} θ = 1 / ${b} θ`,
    explanation: `${a} and ${b} sit opposite each other across the center 1, so each is the reciprocal of the other.`,
    pose: 'wave',
    durationMs: 1750,
    highlightVertices: [a, '1', b],
    arrowPath: [a, '1', b],
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    verify: {
      lhsLabel: `${a} θ`,
      rhsLabel: `1 / ${b} θ`,
      lhs: (t) => evalVertex(a, t),
      rhs: (t) => 1 / evalVertex(b, t),
    },
  };
});

const productSteps: HexagonStep[] = [0, 1, 2, 3, 4, 5].map((i, idx) => {
  const mid = HEX_VERTICES[i];
  const left = HEX_VERTICES[(i + 5) % 6];
  const right = HEX_VERTICES[(i + 1) % 6];
  const count = 18 + idx + 1;
  return {
    id: `prod-${mid.id}`,
    index: count,
    isCoreIdentity: true,
    countedTotal: count,
    group: 'product',
    kicker: 'Rule 3 · Product',
    headline: 'Middle = Left × Right',
    caption: `${mid.label} = ${left.label} × ${right.label}`,
    formula: `${mid.label} θ = ${left.label} θ · ${right.label} θ`,
    explanation: `Pick any corner (${mid.label}) and multiply its two immediate neighbors (${left.label} and ${right.label}).`,
    pose: 'point',
    durationMs: 1850,
    highlightVertices: [left.id, mid.id, right.id],
    arrowPath: [left.id, mid.id, right.id],
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    showAllTriangles: true,
    verify: {
      lhsLabel: `${mid.label} θ`,
      rhsLabel: `${left.label} θ · ${right.label} θ`,
      lhs: (t) => evalVertex(mid.id, t),
      rhs: (t) => evalVertex(left.id, t) * evalVertex(right.id, t),
    },
  };
});

const pythagoreanSteps: HexagonStep[] = HEX_TRIANGLES.map((tri, idx) => {
  const count = 24 + idx + 1;
  return {
    id: `pyth-${tri.id}`,
    index: count,
    isCoreIdentity: true,
    countedTotal: count,
    group: 'pythagorean',
    kicker: 'Rule 4 · Shaded Triangles',
    headline: 'Trace the L-shape in each triangle',
    caption: tri.pathLabel,
    formula: tri.formula,
    explanation: `Inside the ${tri.name.toLowerCase()}, square the two starting corners and add them to equal the square of the third corner.`,
    pose: 'cheer',
    durationMs: 2400,
    highlightVertices: tri.vertices,
    arrowPath: tri.vertices,
    activeTriangle: idx,
    showAllTriangles: true,
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    verify: {
      lhsLabel: tri.lhsText,
      rhsLabel: tri.rhsText,
      lhs: tri.lhs,
      rhs: tri.rhs,
    },
  };
});

export const HEXAGON_STORY_STEPS: HexagonStep[] = [
  {
    id: 'intro-hook',
    index: 0,
    isCoreIdentity: false,
    countedTotal: 0,
    group: 'intro',
    kicker: '27 Identities · 1 Hexagon',
    headline: 'Or just 1 hexagon',
    caption: 'Forget memorizing 27 formulas.',
    formula: 'sin · cos · cot · cosec · sec · tan',
    explanation:
      'Every core trigonometric identity lives on one simple hexagon with 1 placed in the middle.',
    pose: 'cheer',
    durationMs: 2200,
    highlightVertices: [],
    showPerimeter: true,
    showSpokes: false,
    showVertices: false,
    showCenter: false,
  },
  {
    id: 'intro-draw',
    index: 0,
    isCoreIdentity: false,
    countedTotal: 0,
    group: 'intro',
    kicker: 'Draw the Hexagon',
    headline: "Let's draw it",
    caption: 'Place all 6 ratios clockwise around the corners.',
    formula: 'sin → cos → cot → cosec → sec → tan',
    explanation:
      'Notice the pattern: all co-functions (cos, cot, cosec) sit cleanly on the right side of the hexagon.',
    pose: 'wave',
    durationMs: 2600,
    highlightVertices: ['sin', 'cos', 'cot', 'cosec', 'sec', 'tan'],
    showPerimeter: true,
    showSpokes: false,
    showVertices: true,
    showCenter: false,
  },
  {
    id: 'intro-center',
    index: 0,
    isCoreIdentity: false,
    countedTotal: 0,
    group: 'intro',
    kicker: '1 in the Middle',
    headline: 'Join every corner to 1',
    caption: 'Draw the three diagonals crossing through the center.',
    formula: 'Center = 1',
    explanation:
      'Connecting opposite corners through 1 creates the three shaded triangles and unlocks reciprocals.',
    pose: 'point',
    durationMs: 2400,
    highlightVertices: ['1'],
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    showAllTriangles: true,
  },
  ...cwQuotientSteps,
  ...ccwQuotientSteps,
  ...reciprocalSteps,
  ...productSteps,
  ...pythagoreanSteps,
  {
    id: 'outro-summary',
    index: 27,
    isCoreIdentity: false,
    countedTotal: 27,
    group: 'outro',
    kicker: '27 Identities · 1 Hexagon',
    headline: 'Never forget it',
    caption: '12 Quotient · 6 Reciprocal · 6 Product · 3 Pythagorean',
    formula: '27 / 27 identities unlocked',
    explanation:
      'Click any identity in the right panel to jump directly to its arrow path, or drag the angle slider θ to test every rule live.',
    pose: 'cheer',
    durationMs: 3200,
    highlightVertices: ['sin', 'cos', 'cot', 'cosec', 'sec', 'tan', '1'],
    showPerimeter: true,
    showSpokes: true,
    showVertices: true,
    showCenter: true,
    showAllTriangles: true,
  },
];

export const CORE_IDENTITY_STEPS: HexagonStep[] = HEXAGON_STORY_STEPS.filter(
  (s) => s.isCoreIdentity,
);

export const BONUS_IDENTITY_STEPS: HexagonStep[] = [
  ...(['sin', 'cos', 'tan'] as TrigVertexId[]).map((id) => {
    const oppMap: Record<string, TrigVertexId> = {
      sin: 'cosec',
      cos: 'sec',
      tan: 'cot',
    };
    const opp = oppMap[id];
    return {
      id: `bonus-opp-${id}`,
      index: 0,
      isCoreIdentity: false,
      countedTotal: 27,
      group: 'bonus-opposite' as HexagonRuleGroup,
      kicker: 'Bonus · Opposite Product',
      headline: 'Opposite corners multiply to 1',
      caption: `${id} × ${opp} = 1`,
      formula: `${id} θ · ${opp} θ = 1`,
      explanation: `Follow the diagonal straight across the hexagon through 1: multiplying ${id} and ${opp} always equals 1.`,
      pose: 'wave' as PresenterPose,
      durationMs: 2000,
      highlightVertices: [id, '1', opp] as (TrigVertexId | '1')[],
      arrowPath: [id, '1', opp] as (TrigVertexId | '1')[],
      showPerimeter: true,
      showSpokes: true,
      showVertices: true,
      showCenter: true,
      verify: {
        lhsLabel: `${id} θ · ${opp} θ`,
        rhsLabel: '1',
        lhs: (t: number) => evalVertex(id, t) * evalVertex(opp, t),
        rhs: () => 1,
      },
    };
  }),
  ...(
    [
      ['sin', 'cos'],
      ['tan', 'cot'],
      ['sec', 'cosec'],
    ] as [TrigVertexId, TrigVertexId][]
  ).flatMap(([a, b]) => [
    {
      id: `bonus-cof-${a}-${b}`,
      index: 0,
      isCoreIdentity: false,
      countedTotal: 27,
      group: 'bonus-cofunction' as HexagonRuleGroup,
      kicker: 'Bonus · Co-function Mirror',
      headline: 'Read straight across horizontally',
      caption: `${a}(90° − θ) = ${b} θ`,
      formula: `${a}(90° − θ) = ${b} θ`,
      explanation: `Every horizontal pair across the hexagon shares a complementary angle relationship.`,
      pose: 'point' as PresenterPose,
      durationMs: 2000,
      highlightVertices: [a, b] as (TrigVertexId | '1')[],
      arrowPath: [a, b] as (TrigVertexId | '1')[],
      showPerimeter: true,
      showSpokes: true,
      showVertices: true,
      showCenter: true,
      verify: {
        lhsLabel: `${a}(90° − θ)`,
        rhsLabel: `${b} θ`,
        lhs: (t: number) => evalVertex(a, Math.PI / 2 - t),
        rhs: (t: number) => evalVertex(b, t),
      },
    },
    {
      id: `bonus-cof-${b}-${a}`,
      index: 0,
      isCoreIdentity: false,
      countedTotal: 27,
      group: 'bonus-cofunction' as HexagonRuleGroup,
      kicker: 'Bonus · Co-function Mirror',
      headline: 'Read straight across horizontally',
      caption: `${b}(90° − θ) = ${a} θ`,
      formula: `${b}(90° − θ) = ${a} θ`,
      explanation: `Mirror horizontally back from ${b} to ${a} at the complementary angle 90° − θ.`,
      pose: 'point' as PresenterPose,
      durationMs: 2000,
      highlightVertices: [b, a] as (TrigVertexId | '1')[],
      arrowPath: [b, a] as (TrigVertexId | '1')[],
      showPerimeter: true,
      showSpokes: true,
      showVertices: true,
      showCenter: true,
      verify: {
        lhsLabel: `${b}(90° − θ)`,
        rhsLabel: `${a} θ`,
        lhs: (t: number) => evalVertex(b, Math.PI / 2 - t),
        rhs: (t: number) => evalVertex(a, t),
      },
    },
  ]),
];

export const CHAPTER_START_INDICES: { label: string; stepIndex: number; count: string }[] = [
  { label: 'Setup', stepIndex: 0, count: '0' },
  { label: 'Quotient', stepIndex: 3, count: '1–12' },
  { label: 'Reciprocal', stepIndex: 15, count: '13–18' },
  { label: 'Product', stepIndex: 21, count: '19–24' },
  { label: 'Triangles', stepIndex: 27, count: '25–27' },
];
