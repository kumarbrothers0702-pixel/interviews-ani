import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Sigma,
} from 'lucide-react';
import {
  BONUS_IDENTITY_STEPS,
  CHAPTER_START_INDICES,
  CORE_IDENTITY_STEPS,
  HEXAGON_STORY_STEPS,
  HexagonRuleGroup,
  HexagonStep,
  TrigVertexId,
} from '../superHexagonData';
import { SuperHexagonCanvas } from './SuperHexagonCanvas';

export interface MathematicalStudioProps {
  onSwitchToInterview?: () => void;
  onSwitchToAptitude?: () => void;
}

type DeckTab = 'identities' | 'bonus';
const SPEED_OPTIONS = [0.5, 1, 1.5, 2] as const;

const GROUP_LABELS: Record<HexagonRuleGroup, string> = {
  intro: 'Setup',
  'quotient-cw': 'Rule 1A · Quotient (Clockwise)',
  'quotient-ccw': 'Rule 1B · Quotient (Counter-Clockwise)',
  reciprocal: 'Rule 2 · Reciprocal',
  product: 'Rule 3 · Product',
  pythagorean: 'Rule 4 · Shaded Triangles',
  'bonus-opposite': 'Bonus · Opposite Products',
  'bonus-cofunction': 'Bonus · Co-function Mirrors',
  outro: 'Complete',
};

function formatNum(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.round(value * 10000) / 10000;
  return rounded.toFixed(4);
}

export function MathematicalStudio({
  onSwitchToInterview,
  onSwitchToAptitude,
}: MathematicalStudioProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [deckOpen, setDeckOpen] = useState(true);
  const [deckTab, setDeckTab] = useState<DeckTab>('identities');
  const [thetaDeg, setThetaDeg] = useState(30);
  const [overrideStep, setOverrideStep] = useState<HexagonStep | null>(null);
  const [selectedVertex, setSelectedVertex] = useState<TrigVertexId | '1' | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeStep = overrideStep ?? HEXAGON_STORY_STEPS[stepIndex];

  useEffect(() => {
    if (!isPlaying || overrideStep) return;
    const delay = Math.max(450, Math.round(activeStep.durationMs / speed));
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % HEXAGON_STORY_STEPS.length);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isPlaying, overrideStep, activeStep.durationMs, speed, stepIndex]);

  const thetaRad = (thetaDeg * Math.PI) / 180;
  const verification = useMemo(() => {
    if (!activeStep.verify) return null;
    const lhs = activeStep.verify.lhs(thetaRad);
    const rhs = activeStep.verify.rhs(thetaRad);
    return {
      lhsLabel: activeStep.verify.lhsLabel,
      rhsLabel: activeStep.verify.rhsLabel,
      lhs,
      rhs,
      match: Math.abs(lhs - rhs) < 1e-3,
    };
  }, [activeStep, thetaRad]);

  const groupedCore = useMemo(() => {
    const groups: { group: HexagonRuleGroup; label: string; steps: HexagonStep[] }[] = [];
    const order: HexagonRuleGroup[] = [
      'quotient-cw',
      'quotient-ccw',
      'reciprocal',
      'product',
      'pythagorean',
    ];
    for (const g of order) {
      groups.push({
        group: g,
        label: GROUP_LABELS[g],
        steps: CORE_IDENTITY_STEPS.filter((s) => s.group === g),
      });
    }
    return groups;
  }, []);

  const jumpToStoryStep = (idx: number) => {
    setOverrideStep(null);
    setSelectedVertex(null);
    setStepIndex(Math.max(0, Math.min(HEXAGON_STORY_STEPS.length - 1, idx)));
  };

  const handleSelectCoreIdentity = (step: HexagonStep) => {
    const idx = HEXAGON_STORY_STEPS.findIndex((s) => s.id === step.id);
    if (idx !== -1) {
      setOverrideStep(null);
      setStepIndex(idx);
      setIsPlaying(false);
    }
  };

  const handleSelectBonus = (step: HexagonStep) => {
    setIsPlaying(false);
    setOverrideStep(step);
  };

  const handleSelectVertex = (vertex: TrigVertexId | '1') => {
    setSelectedVertex(vertex);
    setIsPlaying(false);
    setOverrideStep(null);
    // Jump to the first core identity that starts with or involves this vertex
    const match = HEXAGON_STORY_STEPS.findIndex(
      (s) =>
        s.isCoreIdentity &&
        (vertex === '1'
          ? s.group === 'reciprocal'
          : s.arrowPath?.[0] === vertex),
    );
    if (match !== -1) {
      setStepIndex(match);
    }
  };

  const handlePrev = () => {
    setIsPlaying(false);
    setOverrideStep(null);
    setStepIndex((prev) => (prev - 1 + HEXAGON_STORY_STEPS.length) % HEXAGON_STORY_STEPS.length);
  };

  const handleNext = () => {
    setIsPlaying(false);
    setOverrideStep(null);
    setStepIndex((prev) => (prev + 1) % HEXAGON_STORY_STEPS.length);
  };

  const handleRestart = () => {
    setOverrideStep(null);
    setSelectedVertex(null);
    setStepIndex(0);
    setIsPlaying(true);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0A0710] text-slate-100">
      {/* Top Bar: clean 3-zone header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-6 border-b border-slate-800/90 bg-[#0D0915] px-5">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <Sigma className="h-4.5 w-4.5 text-[#F472B6]" />
          <span className="text-base font-bold tracking-tight text-white">
            Mathematical Studio
          </span>
        </div>

        <nav className="hidden sm:flex items-center gap-5 text-xs font-medium text-slate-400">
          {onSwitchToInterview && (
            <button
              type="button"
              onClick={onSwitchToInterview}
              className="flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors"
            >
              <Scale className="h-3.5 w-3.5 text-cyan-300" />
              Interview Studio
            </button>
          )}
          {onSwitchToAptitude && (
            <button
              type="button"
              onClick={onSwitchToAptitude}
              className="flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              Aptitude Studio
            </button>
          )}
          <span className="whitespace-nowrap shrink-0 border-b border-[#EC4899] py-1 text-white">
            Trigonometry Hexagon
          </span>
        </nav>

        <button
          type="button"
          onClick={() => setDeckOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#F472B6]/60 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {deckOpen ? (
            <>
              <PanelRightClose className="h-3.5 w-3.5" />
              Hide Deck
            </>
          ) : (
            <>
              <PanelRightOpen className="h-3.5 w-3.5" />
              Show Deck
            </>
          )}
        </button>
      </header>

      {/* Main Two-Zone Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Interactive 2D Stage */}
        <main className="relative flex min-h-0 flex-1 flex-col bg-[#0A0710]">
          <div className="min-h-0 flex-1">
            <SuperHexagonCanvas
              step={activeStep}
              selectedVertex={selectedVertex}
              onSelectVertex={handleSelectVertex}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Playback & Chapter Bar */}
          <div className="shrink-0 border-t border-slate-800/90 bg-[#0D0915] px-4 py-2.5">
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
              {/* Primary transport buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Previous step"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900 text-slate-200 hover:border-[#F472B6]/60 hover:text-white transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (overrideStep) {
                      setOverrideStep(null);
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  className="flex h-9 items-center gap-1.5 rounded-md bg-[#DB2777] px-4 text-xs font-semibold text-white hover:bg-[#EC4899] transition-colors whitespace-nowrap shrink-0"
                >
                  {isPlaying && !overrideStep ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Next step"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900 text-slate-200 hover:border-[#F472B6]/60 hover:text-white transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRestart}
                  aria-label="Restart animation"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-700/80 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Quick chapter jumps */}
              <div className="flex items-center gap-1 overflow-x-auto">
                {CHAPTER_START_INDICES.map((ch, idx) => {
                  const nextStart =
                    CHAPTER_START_INDICES[idx + 1]?.stepIndex ?? HEXAGON_STORY_STEPS.length;
                  const active =
                    !overrideStep && stepIndex >= ch.stepIndex && stepIndex < nextStart;
                  return (
                    <button
                      key={ch.label}
                      type="button"
                      onClick={() => jumpToStoryStep(ch.stepIndex)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#EC4899]/20 text-[#F9A8D4] border border-[#EC4899]/50'
                          : 'border border-transparent text-slate-400 hover:text-white hover:bg-slate-800/70'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>

              {/* Speed switcher */}
              <div className="flex items-center gap-1">
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSpeed(opt)}
                    className={`rounded px-2 py-1 text-xs font-mono tabular-nums transition-colors ${
                      speed === opt
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt}×
                  </button>
                ))}
              </div>
            </div>

            {/* Scrubber bar */}
            <div className="mx-auto mt-2 flex max-w-4xl items-center gap-3">
              <input
                type="range"
                min={0}
                max={HEXAGON_STORY_STEPS.length - 1}
                value={overrideStep ? 0 : stepIndex}
                aria-label="Animation step scrubber"
                onChange={(e) => {
                  setIsPlaying(false);
                  jumpToStoryStep(Number(e.target.value));
                }}
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-slate-800 accent-[#EC4899]"
              />
              <span className="text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                {overrideStep
                  ? 'Bonus'
                  : `${stepIndex + 1} / ${HEXAGON_STORY_STEPS.length}`}
              </span>
            </div>
          </div>
        </main>

        {/* Right Control & Identity Reference Deck */}
        {deckOpen && (
          <aside className="flex w-full shrink-0 flex-col border-t border-slate-800/90 bg-[#0F0B18] lg:h-full lg:w-[360px] lg:border-t-0 lg:border-l">
            {/* Active Rule Explanation */}
            <section className="border-b border-slate-800/90 p-4">
              <div className="flex items-center gap-2 text-xs text-[#F472B6]">
                <span>{activeStep.kicker}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeStep.countedTotal}/27</span>
              </div>
              <p className="mt-2 font-mono text-lg font-bold text-white">
                {activeStep.formula}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                {activeStep.explanation}
              </p>
            </section>

            {/* Live Angle Verification Slider */}
            <section className="border-b border-slate-800/90 p-4">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="theta-slider" className="font-semibold text-slate-200">
                  Live Check · Angle θ
                </label>
                <span className="font-mono tabular-nums text-[#F9A8D4]">{thetaDeg}°</span>
              </div>
              <input
                id="theta-slider"
                type="range"
                min={15}
                max={75}
                step={1}
                value={thetaDeg}
                onChange={(e) => setThetaDeg(Number(e.target.value))}
                className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-[#A855F7]"
              />
              {verification ? (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5 text-xs">
                  <div className="font-mono tabular-nums text-slate-300">
                    <div className="text-slate-400">{verification.lhsLabel}</div>
                    <div className="font-semibold text-white">{formatNum(verification.lhs)}</div>
                  </div>
                  <span className="text-slate-500">=</span>
                  <div className="text-right font-mono tabular-nums text-slate-300">
                    <div className="text-slate-400">{verification.rhsLabel}</div>
                    <div className="font-semibold text-white">{formatNum(verification.rhs)}</div>
                  </div>
                  <span
                    className={`ml-1 text-xs font-semibold ${
                      verification.match ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {verification.match ? 'Match' : 'Check'}
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Step forward or click any identity below to verify LHS = RHS at {thetaDeg}°.
                </p>
              )}
            </section>

            {/* Tabs: Core 27 vs Bonus Rules */}
            <div className="flex items-center gap-1 border-b border-slate-800/90 px-4 py-2">
              <button
                type="button"
                onClick={() => setDeckTab('identities')}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  deckTab === 'identities'
                    ? 'bg-[#EC4899]/20 text-[#F9A8D4]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Core 27 Identities
              </button>
              <button
                type="button"
                onClick={() => setDeckTab('bonus')}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  deckTab === 'bonus'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Bonus Rules (9)
              </button>
            </div>

            {/* Scrollable identity list */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 space-y-4">
              {deckTab === 'identities' ? (
                groupedCore.map(({ group, label, steps }) => (
                  <div key={group}>
                    <h3 className="mb-1.5 text-xs font-semibold text-slate-400">{label}</h3>
                    <div className="divide-y divide-slate-800/70">
                      {steps.map((s) => {
                        const isActive = !overrideStep && activeStep.id === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleSelectCoreIdentity(s)}
                            className={`flex w-full items-center justify-between py-2 px-2 text-left text-xs transition-colors rounded ${
                              isActive
                                ? 'bg-[#EC4899]/18 text-white'
                                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                            }`}
                          >
                            <span className="font-mono">{s.formula}</span>
                            <span className="ml-2 font-mono tabular-nums text-[11px] text-slate-500">
                              #{s.index}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="mb-1.5 text-xs font-semibold text-slate-400">
                      Opposite Products (= 1)
                    </h3>
                    <div className="divide-y divide-slate-800/70">
                      {BONUS_IDENTITY_STEPS.filter((s) => s.group === 'bonus-opposite').map(
                        (s) => {
                          const isActive = overrideStep?.id === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleSelectBonus(s)}
                              className={`flex w-full items-center justify-between py-2 px-2 text-left text-xs transition-colors rounded ${
                                isActive
                                  ? 'bg-[#C084FC]/20 text-white'
                                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                              }`}
                            >
                              <span className="font-mono">{s.formula}</span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="mb-1.5 text-xs font-semibold text-slate-400">
                      Co-function Horizontal Mirrors
                    </h3>
                    <div className="divide-y divide-slate-800/70">
                      {BONUS_IDENTITY_STEPS.filter((s) => s.group === 'bonus-cofunction').map(
                        (s) => {
                          const isActive = overrideStep?.id === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => handleSelectBonus(s)}
                              className={`flex w-full items-center justify-between py-2 px-2 text-left text-xs transition-colors rounded ${
                                isActive
                                  ? 'bg-sky-500/20 text-white'
                                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                              }`}
                            >
                              <span className="font-mono">{s.formula}</span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
