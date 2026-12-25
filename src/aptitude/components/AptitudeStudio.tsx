import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  FolderOpen,
  Lightbulb,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  Compass,
  Sigma,
} from 'lucide-react';
import { InterviewAudioController } from '../../interview/audio';
import { QUESTIONS, TOPICS, TOPIC_MAP, getQuestionsByTopic, getThemeForTopic } from '../curriculum';
import { LAB_0_ITEMS, Lab0Item } from '../lab0Catalog';
import { CharacterAssetStudio } from '../../characters/components/CharacterAssetStudio';
import { AptitudeStageController } from '../stage';
import { Lab0InterviewPreview } from './Lab0InterviewPreview';
import {
  AptitudeQuestion,
  PlaybackSpeed,
  RenderQuality,
  TopicId,
  getDefaultParams,
  paramsAreExperimental,
} from '../types';

export interface AptitudeStudioProps {
  /** Future-proof toggle for Practice Mode to hide solutions until unlocked. */
  showSolution?: boolean;
  /** Future-proof toggle to render or pause the 3D WebGL stage. */
  showAnimation?: boolean;
  /** Optional initial question ID (defaults to Q1). */
  initialQuestionId?: string;
  /** Callback invoked when the active question or calculation step changes. */
  onStepChange?: (questionId: string, stepIndex: number) => void;
  /** Optional handler to switch back to Patternify Interview Studio. */
  onSwitchToInterview?: () => void;
  /** Optional handler to switch to Mathematical Studio. */
  onSwitchToMathematical?: () => void;
}

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 1, 1.5, 2];
const BASE_DURATION_SEC = 14;

export function AptitudeStudio({
  showSolution = true,
  showAnimation = true,
  initialQuestionId,
  onStepChange,
  onSwitchToInterview,
  onSwitchToMathematical,
}: AptitudeStudioProps) {
  const initialQuestion =
    (initialQuestionId ? QUESTIONS.find((q) => q.id === initialQuestionId) : undefined) ?? QUESTIONS[0];

  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(initialQuestion.id);
  const [paramsByQuestion, setParamsByQuestion] = useState<Record<string, Record<string, number>>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<TopicId, boolean>>(() => {
    const map = {} as Record<TopicId, boolean>;
    for (const t of TOPICS) map[t.id] = false;
    map[initialQuestion.topicId] = true;
    return map;
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [solutionOpen, setSolutionOpen] = useState(showSolution);
  const [paramsOpen, setParamsOpen] = useState(false);

  // lab 0 animation archive section (shown directly under the 30 questions in the sidebar)
  const [lab0Expanded, setLab0Expanded] = useState(true);
  const [selectedLab0Id, setSelectedLab0Id] = useState<string | null>(null);
  const [lab0Copied, setLab0Copied] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [quality, setQuality] = useState<RenderQuality>('balanced');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<AptitudeStageController | null>(null);
  const audioRef = useRef<InterviewAudioController | null>(null);
  const lastNarratedKeyRef = useRef<string>('');
  const lastStepReportedRef = useRef<string>('');

  const selectedLab0: Lab0Item | null = useMemo(
    () => (selectedLab0Id ? LAB_0_ITEMS.find((it) => it.id === selectedLab0Id) ?? null : null),
    [selectedLab0Id],
  );
  const activeLab0IsInterview = selectedLab0?.preview.kind === 'interview';
  const activeLab0IsCharacters = selectedLab0?.preview.kind === 'characters';
  const activeLab0IsCustomStage = activeLab0IsInterview || activeLab0IsCharacters;

  const questionIndex = useMemo(
    () => Math.max(0, QUESTIONS.findIndex((q) => q.id === selectedQuestionId)),
    [selectedQuestionId],
  );
  const question: AptitudeQuestion = QUESTIONS[questionIndex];
  const topic = TOPIC_MAP[question.topicId];
  const theme = useMemo(() => getThemeForTopic(question.topicId), [question.topicId]);

  const currentParams = useMemo(() => {
    const defaults = getDefaultParams(question);
    const saved = paramsByQuestion[question.id];
    return saved ? { ...defaults, ...saved } : defaults;
  }, [question, paramsByQuestion]);

  const isExperimental = useMemo(
    () => paramsAreExperimental(question, currentParams),
    [question, currentParams],
  );

  const solved = useMemo(() => question.solve(currentParams), [question, currentParams]);

  const activeStepIndex = useMemo(() => {
    const idx = solved.steps.findIndex(
      (s, i) =>
        progress >= s.startProgress &&
        (progress < s.endProgress || i === solved.steps.length - 1),
    );
    return idx >= 0 ? idx : 0;
  }, [solved.steps, progress]);

  const activeStep = solved.steps[activeStepIndex];

  // Sync solution drawer if parent changes showSolution prop
  useEffect(() => {
    setSolutionOpen(showSolution);
  }, [showSolution]);

  // Initialize optional SpeechSynthesis helper
  useEffect(() => {
    const audio = new InterviewAudioController();
    audioRef.current = audio;
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setVoiceMuted(voiceMuted);
  }, [voiceMuted]);

  // Mount Three.js stage host when showing an aptitude 3D scene (unmount cleanly for custom lab 0 previews)
  useEffect(() => {
    if (!showAnimation || activeLab0IsCustomStage || !stageContainerRef.current) return;
    const controller = new AptitudeStageController(stageContainerRef.current, quality);
    stageRef.current = controller;
    controller.loadQuestion(question, solved, theme);
    controller.updateState(progress, solved);
    return () => {
      controller.dispose();
      stageRef.current = null;
    };
    // Intentionally mount once per activeLab0IsCustomStage / showAnimation state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAnimation, activeLab0IsCustomStage]);

  useEffect(() => {
    stageRef.current?.setQuality(quality);
  }, [quality]);

  // Load current question & solved state into Three.js stage
  useEffect(() => {
    if (!stageRef.current) return;
    stageRef.current.loadQuestion(question, solved, theme);
  }, [question, solved, theme]);

  // Push progress & live recalculated math metrics to 3D stage
  useEffect(() => {
    stageRef.current?.updateState(progress, solved);
  }, [progress, solved]);

  // Notify external listeners when step changes
  useEffect(() => {
    const reportKey = `${question.id}:${activeStepIndex}`;
    if (lastStepReportedRef.current !== reportKey) {
      lastStepReportedRef.current = reportKey;
      onStepChange?.(question.id, activeStepIndex);
    }
  }, [question.id, activeStepIndex, onStepChange]);

  // Optional TTS voice narration when playing transitions to a new step
  useEffect(() => {
    if (!isPlaying || !activeStep) return;
    const key = `${question.id}:${activeStepIndex}:${isExperimental ? 'exp' : 'orig'}`;
    if (lastNarratedKeyRef.current === key) return;
    lastNarratedKeyRef.current = key;

    if (!voiceMuted && audioRef.current) {
      audioRef.current.speak(activeStep.narration, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    }
  }, [isPlaying, activeStep, activeStepIndex, question.id, voiceMuted, isExperimental]);

  // Playback animation timeline loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const stepLoop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) * 0.001);
      lastTime = now;
      const deltaProgress = (dt * speed) / BASE_DURATION_SEC;

      setProgress((prev) => {
        const next = prev + deltaProgress;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(stepLoop);
    };

    rafId = window.requestAnimationFrame(stepLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, speed]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const selectQuestion = useCallback((q: AptitudeQuestion) => {
    audioRef.current?.cancelSpeech();
    setIsSpeaking(false);
    lastNarratedKeyRef.current = '';
    setSelectedLab0Id(null);
    setSelectedQuestionId(q.id);
    setExpandedTopics((prev) => ({ ...prev, [q.topicId]: true }));
    setProgress(0);
    setIsPlaying(false);
  }, []);

  const selectLab0Item = useCallback((item: Lab0Item) => {
    audioRef.current?.cancelSpeech();
    setIsSpeaking(false);
    lastNarratedKeyRef.current = '';
    setLab0Copied(false);
    setSelectedLab0Id(item.id);
    setLab0Expanded(true);
    setSolutionOpen(true);
    if (item.preview.kind === 'question') {
      setSelectedQuestionId(item.preview.questionId);
      setProgress(0.35);
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, []);

  const handleCopyLab0Code = useCallback(() => {
    if (!selectedLab0) return;
    navigator.clipboard?.writeText(selectedLab0.code).then(() => {
      setLab0Copied(true);
      window.setTimeout(() => setLab0Copied(false), 1800);
    }).catch(() => {});
  }, [selectedLab0]);

  const handlePrevQuestion = useCallback(() => {
    const prevIdx = (questionIndex - 1 + QUESTIONS.length) % QUESTIONS.length;
    selectQuestion(QUESTIONS[prevIdx]);
  }, [questionIndex, selectQuestion]);

  const handleNextQuestion = useCallback(() => {
    const nextIdx = (questionIndex + 1) % QUESTIONS.length;
    selectQuestion(QUESTIONS[nextIdx]);
  }, [questionIndex, selectQuestion]);

  const togglePlay = useCallback(() => {
    audioRef.current?.unlock();
    if (isPlaying) {
      setIsPlaying(false);
      audioRef.current?.cancelSpeech();
      setIsSpeaking(false);
      return;
    }
    if (progress >= 0.999) {
      setProgress(0);
      lastNarratedKeyRef.current = '';
    }
    setIsPlaying(true);
  }, [isPlaying, progress]);

  const handleRestart = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.cancelSpeech();
    setIsSpeaking(false);
    lastNarratedKeyRef.current = '';
    setProgress(0);
    setIsPlaying(true);
  }, []);

  const jumpToStep = useCallback(
    (stepIdx: number) => {
      const clamped = Math.max(0, Math.min(solved.steps.length - 1, stepIdx));
      const target = solved.steps[clamped];
      if (!target) return;
      audioRef.current?.cancelSpeech();
      setIsSpeaking(false);
      lastNarratedKeyRef.current = '';
      setProgress(target.startProgress + 0.002);
    },
    [solved.steps],
  );

  const handleReplayNarration = useCallback(() => {
    if (!activeStep || !audioRef.current) return;
    audioRef.current.unlock();
    if (voiceMuted) {
      setVoiceMuted(false);
      audioRef.current.setVoiceMuted(false);
    }
    audioRef.current.speak(activeStep.narration, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }, [activeStep, voiceMuted]);

  const handleToggleFullscreen = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {
        // Ignore if browser rejects fullscreen in sandboxed iframes
      });
    } else {
      document.exitFullscreen?.().catch(() => {
        // Ignore exit failure
      });
    }
  }, []);

  const updateParam = useCallback(
    (key: string, value: number) => {
      if (!Number.isFinite(value)) return;
      const paramDef = question.parameters.find((p) => p.key === key);
      if (!paramDef) return;
      const clamped = Math.max(paramDef.min, Math.min(paramDef.max, value));
      setParamsByQuestion((prev) => ({
        ...prev,
        [question.id]: {
          ...getDefaultParams(question),
          ...(prev[question.id] ?? {}),
          [key]: clamped,
        },
      }));
    },
    [question],
  );

  const resetParams = useCallback(() => {
    setParamsByQuestion((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
  }, [question.id]);

  const toggleTopic = useCallback((topicId: TopicId) => {
    setExpandedTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  }, []);

  const elapsedSimSec = progress * BASE_DURATION_SEC;

  return (
    <div
      ref={rootRef}
      className="flex h-screen w-screen overflow-hidden bg-[#0B1220] text-slate-100 select-none"
    >
      {/* ─── Left Sidebar: 15 Topics & 30 Questions ───────────────────────────── */}
      {sidebarOpen && (
        <aside className="flex w-72 shrink-0 flex-col border-r border-slate-700/70 bg-[#0E1626] z-20">
          {/* Brand Header */}
          <div className="flex items-center justify-between border-b border-slate-700/70 px-3.5 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 font-mono text-sm font-bold text-amber-300">
                P
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold tracking-tight text-white">
                  Patternify Lab
                </div>
                <div className="truncate text-[11px] font-medium text-cyan-300/90">
                  Aptitude Studio
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              title="Collapse sidebar"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          {/* Prev / Next Quick Bar */}
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 bg-[#0B1220]/70">
            <button
              type="button"
              onClick={handlePrevQuestion}
              className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-1 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="font-mono text-[11px] text-slate-400">
              Q{String(question.number).padStart(2, '0')} / {QUESTIONS.length}
            </span>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/60 px-2 py-1 text-xs font-medium text-slate-200 hover:border-cyan-500/60 hover:text-white transition-colors"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Topic Tree */}
          <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
            {TOPICS.map((t) => {
              const items = getQuestionsByTopic(t.id);
              const isExpanded = Boolean(expandedTopics[t.id]);
              const containsActive = items.some((q) => q.id === question.id);

              return (
                <div
                  key={t.id}
                  className={`rounded-lg border transition-colors ${
                    containsActive
                      ? 'border-slate-600/80 bg-[#131F35]'
                      : 'border-transparent hover:bg-slate-800/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTopic(t.id)}
                    className="flex w-full items-center gap-2 px-2.5 py-2 text-left"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: t.accentHex }}
                    />
                    <span
                      className={`flex-1 truncate text-xs font-semibold ${
                        containsActive ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {t.shortName}
                    </span>
                    <span className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                      {items.length}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                        isExpanded ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="space-y-0.5 px-1.5 pb-1.5">
                      {items.map((item) => {
                        const isActive = !selectedLab0 && item.id === question.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectQuestion(item)}
                            className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                              isActive
                                ? 'bg-slate-700/80 text-white border border-slate-500/70'
                                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                            }`}
                          >
                            <span
                              className="mt-0.5 shrink-0 font-mono text-[10px] font-semibold"
                              style={{ color: isActive ? '#38BDF8' : '#94A3B8' }}
                            >
                              {String(item.number).padStart(2, '0')}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[12px] font-medium leading-tight">
                                {item.title}
                              </span>
                              <span className="block text-[10px] text-slate-400 mt-0.5">
                                {item.difficulty}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* lab 0 — All Animations & Copied Source Folder */}
            <div className="pt-2 mt-2 border-t border-slate-700/80">
              <div
                className={`rounded-lg border transition-colors ${
                  selectedLab0
                    ? 'border-amber-400/70 bg-[#1B1A26]'
                    : 'border-amber-400/35 bg-[#121927]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setLab0Expanded((v) => !v)}
                  className="flex w-full items-center gap-2 px-2.5 py-2 text-left"
                >
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span className="flex-1 truncate text-xs font-bold tracking-wide text-amber-200">
                    lab 0
                  </span>
                  <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                    {LAB_0_ITEMS.length}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-amber-300/80 transition-transform ${
                      lab0Expanded ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>

                {lab0Expanded && (
                  <div className="space-y-0.5 px-1.5 pb-1.5">
                    {LAB_0_ITEMS.map((item) => {
                      const isActive = selectedLab0?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectLab0Item(item)}
                          className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                            isActive
                              ? 'bg-amber-500/20 text-white border border-amber-400/60'
                              : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                          }`}
                        >
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: item.accentHex }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] font-medium leading-tight">
                              {item.title}
                            </span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">
                              {item.group}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </nav>

          {/* Switch Studios Footer */}
          {(onSwitchToInterview || onSwitchToMathematical) && (
            <div className="space-y-1.5 border-t border-slate-700/70 p-2.5 bg-[#0B1220]/90">
              {onSwitchToInterview && (
                <button
                  type="button"
                  onClick={onSwitchToInterview}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/22 hover:text-white transition-colors"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Open Interview Studio
                </button>
              )}
              {onSwitchToMathematical && (
                <button
                  type="button"
                  onClick={onSwitchToMathematical}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-pink-400/50 bg-pink-500/12 px-3 py-2 text-xs font-semibold text-pink-200 hover:bg-pink-500/22 hover:text-white transition-colors"
                >
                  <Sigma className="h-3.5 w-3.5" />
                  Open Mathematical Studio
                </button>
              )}
            </div>
          )}
        </aside>
      )}

      {/* ─── Main Workspace Column ────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Question Header Bar */}
        <header className="border-b border-slate-700/70 bg-[#101A2C] px-4 py-2.5 z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Open sidebar"
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700/80 bg-slate-800/80 text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              )}

              <div className="min-w-0 flex-1">
                {selectedLab0 ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-100">
                        <FolderOpen className="h-3 w-3 text-amber-300" />
                        lab 0 · {selectedLab0.group}
                      </span>
                      <span className="font-mono text-xs text-white font-semibold">
                        {selectedLab0.title}
                      </span>
                    </div>
                    <p className="text-[13px] leading-snug text-slate-200 font-medium select-text">
                      {selectedLab0.description}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          borderColor: `${topic.accentHex}70`,
                          backgroundColor: `${topic.accentHex}20`,
                          color: '#F8FAFC',
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: topic.accentHex }}
                        />
                        {topic.name}
                      </span>
                      <span className="font-mono text-xs text-slate-300 font-semibold">
                        Q{String(question.number).padStart(2, '0')} · {question.title}
                      </span>
                      <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                        {question.difficulty}
                      </span>
                      {isExperimental && (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-400/60 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                          <Sparkles className="h-3 w-3" />
                          Experimental Values
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] leading-snug text-slate-100 font-medium select-text">
                      {solved.statement}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Right Header Controls */}
            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              {!sidebarOpen && onSwitchToInterview && (
                <button
                  type="button"
                  onClick={onSwitchToInterview}
                  title="Switch to Interview Studio"
                  className="flex h-8 items-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Interview</span>
                </button>
              )}
              {!sidebarOpen && onSwitchToMathematical && (
                <button
                  type="button"
                  onClick={onSwitchToMathematical}
                  title="Switch to Mathematical Studio"
                  className="flex h-8 items-center gap-1.5 rounded-md border border-pink-400/50 bg-pink-500/15 px-2.5 text-xs font-semibold text-pink-200 hover:bg-pink-500/25 transition-colors"
                >
                  <Sigma className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Math</span>
                </button>
              )}

              {!selectedLab0 && (
                <button
                  type="button"
                  onClick={() => setParamsOpen((v) => !v)}
                  className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                    paramsOpen || isExperimental
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-100'
                      : 'border-slate-700/80 bg-slate-800/80 text-slate-200 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">What-If</span>
                </button>
              )}

              {showSolution && (
                <button
                  type="button"
                  onClick={() => setSolutionOpen((v) => !v)}
                  title={solutionOpen ? `Hide ${selectedLab0 ? 'code' : 'solution'} panel` : `Show ${selectedLab0 ? 'code' : 'solution'} panel`}
                  className="flex h-8 items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-800/80 px-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
                >
                  {solutionOpen ? (
                    <PanelRightClose className="h-3.5 w-3.5" />
                  ) : (
                    <PanelRightOpen className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden md:inline">{selectedLab0 ? 'Code' : 'Solution'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-700/80 bg-slate-800/80 text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsible What-If Parameter Drawer */}
          {!selectedLab0 && paramsOpen && (
            <div className="mt-2.5 rounded-lg border border-amber-400/40 bg-[#0B1220] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Interactive Parameters — Live Math &amp; 3D Recalculation
                </div>
                <button
                  type="button"
                  onClick={resetParams}
                  disabled={!isExperimental}
                  className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200 hover:border-amber-400/60 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Reset to Original
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {question.parameters.map((param) => {
                  const val = currentParams[param.key] ?? param.defaultValue;
                  const changed = Math.abs(val - param.defaultValue) > 1e-6;
                  return (
                    <div
                      key={param.key}
                      className={`rounded-md border px-2.5 py-2 ${
                        changed
                          ? 'border-amber-400/60 bg-amber-500/10'
                          : 'border-slate-700/70 bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor={`param-${question.id}-${param.key}`}
                          className="text-[11px] font-medium text-slate-200"
                        >
                          {param.label}
                        </label>
                        <span className="font-mono text-[10px] text-slate-400">
                          Orig: {param.defaultValue}
                          {param.unit ? ` ${param.unit}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          id={`param-${question.id}-${param.key}`}
                          type="range"
                          min={param.min}
                          max={param.max}
                          step={param.step}
                          value={val}
                          onChange={(e) => updateParam(param.key, Number(e.target.value))}
                          className="flex-1 accent-amber-400 cursor-pointer"
                        />
                        <input
                          type="number"
                          min={param.min}
                          max={param.max}
                          step={param.step}
                          value={val}
                          onChange={(e) => updateParam(param.key, Number(e.target.value))}
                          className="w-16 rounded border border-slate-600 bg-slate-950 px-1.5 py-0.5 text-right font-mono text-xs text-white focus:border-amber-400 focus:outline-none"
                        />
                        {param.unit && (
                          <span className="w-8 text-[10px] text-slate-400 truncate">
                            {param.unit}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {/* Center 3D Diorama Viewport */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#DCE4EE]">
          {!showAnimation ? (
            <div className="flex h-full w-full items-center justify-center bg-slate-900 text-slate-400 text-sm">
              3D Visualization paused for Practice Mode.
            </div>
          ) : activeLab0IsCharacters ? (
            <CharacterAssetStudio />
          ) : activeLab0IsInterview ? (
            <Lab0InterviewPreview />
          ) : (
            <div ref={stageContainerRef} className="h-full w-full" />
          )}

          {/* Top-right subtle camera reset button */}
          {showAnimation && !activeLab0IsCustomStage && (
            <button
              type="button"
              onClick={() => stageRef.current?.resetCamera()}
              title="Reset camera angle"
              className="absolute right-3 top-3 flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0F172A]/88 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 hover:border-cyan-400/70 hover:text-white transition-colors"
            >
              <Compass className="h-3.5 w-3.5 text-cyan-300" />
              Reset View
            </button>
          )}

          {/* Bottom-left live synchronized step banner (no backdrop-filter over WebGL) */}
          {!activeLab0IsCustomStage && activeStep && (
            <div className="pointer-events-none absolute left-3 bottom-3 max-w-md rounded-lg border border-slate-700/80 bg-[#0F172A]/90 px-3 py-2 shadow-lg">
              <div className="flex items-center gap-2 mb-0.5">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: selectedLab0 ? selectedLab0.accentHex : topic.accentHex }}
                />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  {selectedLab0 ? `lab 0 · ${selectedLab0.group}` : `Step ${activeStepIndex + 1} / ${solved.steps.length}`}
                </span>
                <span className="truncate text-xs font-semibold text-white">
                  {selectedLab0 ? selectedLab0.title : activeStep.title}
                </span>
              </div>
              <div className="font-mono text-xs text-amber-200 truncate">
                {activeStep.expression} = <span className="text-white font-semibold">{activeStep.result}</span>
              </div>
            </div>
          )}

          {/* Subtle drag-orbit hint */}
          {!activeLab0IsCustomStage && (
            <div className="pointer-events-none absolute right-3 bottom-3 hidden sm:block rounded-md border border-slate-700/60 bg-[#0F172A]/75 px-2 py-1 text-[10px] text-slate-200">
              Drag to orbit · Scroll to zoom
            </div>
          )}
        </div>

        {/* Bottom Reusable Playback Control Bar */}
        {!activeLab0IsCustomStage && (
        <footer className="border-t border-slate-700/80 bg-[#0E1626] px-3 py-2 z-10">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Transport Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleRestart}
                title="Restart simulation"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => jumpToStep(activeStepIndex - 1)}
                disabled={activeStepIndex <= 0}
                title="Previous step"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-400/60 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                title={isPlaying ? 'Pause' : 'Play'}
                className="flex h-8 items-center gap-1.5 rounded-md border border-cyan-400/70 bg-cyan-500/20 px-3 text-xs font-semibold text-white hover:bg-cyan-500/30 transition-colors"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    {progress >= 0.999 ? 'Replay' : 'Play'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => jumpToStep(activeStepIndex + 1)}
                disabled={activeStepIndex >= solved.steps.length - 1}
                title="Next step"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:border-cyan-400/60 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Scrubber Timeline with Step Notches */}
            <div className="relative flex min-w-[160px] flex-1 items-center gap-2.5">
              <span className="w-10 text-right font-mono text-[11px] text-slate-300">
                {elapsedSimSec.toFixed(1)}s
              </span>
              <div className="relative flex-1 flex items-center h-6">
                {/* Step marker dots */}
                {solved.steps.map((s, idx) => (
                  <button
                    key={`${question.id}-mark-${idx}`}
                    type="button"
                    onClick={() => jumpToStep(idx)}
                    title={`Step ${idx + 1}: ${s.title}`}
                    style={{ left: `${s.startProgress * 100}%` }}
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-1 rounded-full z-0 transition-colors ${
                      idx <= activeStepIndex ? 'bg-cyan-400' : 'bg-slate-600'
                    }`}
                  />
                ))}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.002}
                  value={progress}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setProgress(next);
                  }}
                  aria-label="Animation timeline scrubber"
                  className="relative z-10 w-full cursor-pointer accent-cyan-400 h-1.5"
                />
              </div>
              <span className="w-10 font-mono text-[11px] text-slate-400">
                {BASE_DURATION_SEC.toFixed(0)}s
              </span>
            </div>

            {/* Speed Selector */}
            <div className="flex items-center rounded-md border border-slate-700/80 bg-[#0B1220] p-0.5">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSpeed(opt)}
                  className={`rounded px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    speed === opt
                      ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {opt}x
                </button>
              ))}
            </div>

            {/* Voice Narration Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setVoiceMuted((m) => !m)}
                title={voiceMuted ? 'Unmute narration' : 'Mute narration'}
                className={`flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                  voiceMuted
                    ? 'border-slate-700 bg-slate-800/70 text-slate-400'
                    : isSpeaking
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:text-white'
                }`}
              >
                {voiceMuted ? (
                  <VolumeX className="h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={handleReplayNarration}
                title="Speak current step narration"
                className="flex h-8 items-center rounded-md border border-slate-700 bg-slate-800/80 px-2 text-[11px] font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
              >
                Narrate
              </button>
            </div>

            {/* Render Quality Selector */}
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as RenderQuality)}
              aria-label="Render quality"
              className="h-8 rounded-md border border-slate-700 bg-[#0B1220] px-2 text-[11px] font-semibold text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="performance">Perf</option>
              <option value="balanced">Balanced</option>
              <option value="high">High</option>
            </select>
          </div>
        </footer>
        )}
      </div>

      {/* ─── Right Panel: lab 0 Code Viewer OR Synchronized Solution ───────────── */}
      {showSolution && solutionOpen && (
        <aside className="flex w-80 xl:w-96 shrink-0 flex-col border-l border-slate-700/70 bg-[#0E1626] z-20">
          {selectedLab0 ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-700/70 px-3.5 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-200">
                  <Code2 className="h-4 w-4 text-amber-300" />
                  lab 0 Source Code
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyLab0Code}
                    className="flex h-7 items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/15 px-2 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/25 transition-colors"
                  >
                    {lab0Copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {lab0Copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSolutionOpen(false)}
                    title="Collapse code panel"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
                  >
                    <PanelRightClose className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="border-b border-slate-800 bg-[#0B1220] px-3 py-2 font-mono text-[10px] text-cyan-300 break-all select-text">
                {selectedLab0.filePath}
              </div>
              <div className="flex-1 overflow-auto bg-[#090F1A] p-3 select-text">
                <pre className="font-mono text-[10.5px] leading-relaxed text-slate-200 whitespace-pre">
                  {selectedLab0.code}
                </pre>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-slate-700/70 px-3.5 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200">
                  <BookOpen className="h-4 w-4 text-cyan-300" />
                  Solution &amp; Formula
                </div>
                <button
                  type="button"
                  onClick={() => setSolutionOpen(false)}
                  title="Collapse solution panel"
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-700/80 bg-slate-800/70 text-slate-300 hover:border-slate-500 hover:text-white transition-colors"
                >
                  <PanelRightClose className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5 select-text">
            {/* Given Information */}
            <section>
              <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Given Information
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {solved.given.map((g, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-slate-700/70 bg-[#121D31] px-2.5 py-1.5"
                  >
                    <div className="text-[10px] text-slate-400 truncate">{g.label}</div>
                    <div className="font-mono text-xs font-semibold text-white truncate">
                      {g.value}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Core Formula */}
            <section className="rounded-lg border border-cyan-500/40 bg-cyan-950/35 px-3 py-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300 mb-1">
                Relevant Formula
              </div>
              <div className="font-mono text-xs font-semibold text-white leading-relaxed">
                {solved.formula}
              </div>
            </section>

            {/* Step-by-Step Calculation */}
            <section>
              <div className="mb-1.5 flex items-center justify-between">
                <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Step-by-Step Calculation
                </h3>
                <span className="text-[10px] text-slate-500">Click step to jump</span>
              </div>
              <div className="space-y-2">
                {solved.steps.map((step, idx) => {
                  const isActive = idx === activeStepIndex;
                  const isDone = idx < activeStepIndex;
                  return (
                    <button
                      key={`${question.id}-step-${idx}`}
                      type="button"
                      onClick={() => jumpToStep(idx)}
                      style={
                        isActive
                          ? { borderColor: topic.accentHex }
                          : undefined
                      }
                      className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? 'bg-[#16233B] text-white'
                          : isDone
                            ? 'border-slate-700/80 bg-[#111A2B] text-slate-200 hover:border-slate-500'
                            : 'border-slate-800 bg-[#0C1422] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold flex items-center gap-1.5">
                          <span
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full font-mono text-[10px] font-bold"
                            style={{
                              backgroundColor: isActive ? topic.accentHex : isDone ? '#0E7490' : '#334155',
                              color: '#FFFFFF',
                            }}
                          >
                            {idx + 1}
                          </span>
                          {step.title}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {Math.round(step.startProgress * 100)}%
                        </span>
                      </div>
                      {step.formula && (
                        <div className="font-mono text-[10px] text-cyan-300/90 mb-0.5">
                          {step.formula}
                        </div>
                      )}
                      <div className="font-mono text-xs text-amber-200 leading-snug">
                        {step.expression}
                      </div>
                      <div className="font-mono text-xs font-bold text-white mt-0.5">
                        = {step.result}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                        {step.explanation}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Final Answer */}
            <section
              className="rounded-lg border px-3.5 py-3"
              style={{
                borderColor: `${topic.accentHex}99`,
                backgroundColor: `${topic.accentHex}1F`,
              }}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-200 mb-0.5">
                {isExperimental ? 'Experimental Final Answer' : 'Final Answer'}
              </div>
              <div className="font-mono text-lg font-bold text-white leading-tight">
                {solved.finalAnswer}
              </div>
            </section>

            {/* Optional Shortcut Method */}
            {solved.shortcut && (
              <section className="rounded-lg border border-amber-400/45 bg-amber-950/30 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Shortcut Method
                </div>
                <p className="text-[11px] leading-relaxed text-amber-100/95">
                  {solved.shortcut}
                </p>
              </section>
            )}
              </div>
            </>
          )}
        </aside>
      )}
    </div>
  );
}
