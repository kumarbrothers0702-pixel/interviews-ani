import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  HelpCircle,
  Maximize2,
  Minimize2,
  Pencil,
  RotateCcw,
  Scale,
  Target,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { InterviewAudioController } from '../audio';
import {
  createInitialCoinLocations,
  formatOutcomeLabel,
  formatOutcomeShort,
  formatTimer,
  getCoinsAtLocation,
  NineCoinsSessionEngine,
} from '../engine';
import { InterviewSceneController } from '../scene';
import {
  ALL_COINS,
  APPROACH_DIALOGUE,
  CameraPreset,
  CoinId,
  CoinLocation,
  GUIDANCE_DIALOGUE,
  INACTIVITY_DIALOGUE,
  INTRO_DIALOGUE,
  InterviewAssessment,
  InterviewerMood,
  InterviewPhase,
  MINIMUM_WEIGHINGS,
  POST_WEIGH_DIALOGUE,
  ScaleOutcome,
  SUBMIT_PROMPT_DIALOGUE,
  TARGET_DURATION_SECONDS,
  WeighingRecord,
} from '../types';

export interface InterviewStudioProps {
  /** Optional hook when embedding inside Patternify Lab */
  onComplete?: (assessment: InterviewAssessment) => void;
  /** Optional deterministic seed coin for automated testing or demos */
  fixedLighterCoin?: CoinId;
}

function PatternifyMark() {
  return (
    <div className="w-9 h-9 rounded-full flex items-center justify-center border border-[#F59E0B]/70 bg-[#1B1610] shadow-[0_0_16px_rgba(245,158,11,0.3)] shrink-0">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 20V5H13.5C16.26 5 18.5 7.24 18.5 10C18.5 12.76 16.26 15 13.5 15H7"
          stroke="#F59E0B"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function InterviewStudio({ onComplete, fixedLighterCoin }: InterviewStudioProps) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<InterviewSceneController | null>(null);
  const audioRef = useRef<InterviewAudioController | null>(null);
  const engineRef = useRef<NineCoinsSessionEngine>(new NineCoinsSessionEngine(fixedLighterCoin));

  // Core interview state machine
  const [phase, setPhase] = useState<InterviewPhase>('intro');
  const [coinLocations, setCoinLocations] = useState<Record<CoinId, CoinLocation>>(() =>
    createInitialCoinLocations(),
  );
  const [selectedCoin, setSelectedCoin] = useState<CoinId | null>(null);
  const [history, setHistory] = useState<WeighingRecord[]>([]);
  const [predictedWeighings, setPredictedWeighings] = useState<number | null>(null);
  const [predictionDraft, setPredictionDraft] = useState<string>('');
  const [predictionError, setPredictionError] = useState<string | null>(null);

  const [lastOutcome, setLastOutcome] = useState<ScaleOutcome | null>(null);
  const [isScaleWeighing, setIsScaleWeighing] = useState(false);
  const [scaleError, setScaleError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [mood, setMood] = useState<InterviewerMood>('idle');
  const [dialogueText, setDialogueText] = useState<string>('');
  const [dialogueNote, setDialogueNote] = useState<string | null>(null);

  // Audio & HUD controls
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [clockMuted, setClockMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('room');
  const [logCollapsed, setLogCollapsed] = useState(false);

  // Submission & Feedback state
  const [answerDraft, setAnswerDraft] = useState<string>('');
  const [answerCoin, setAnswerCoin] = useState<CoinId | null>(null);
  const [reasoning, setReasoning] = useState('');
  const [confirmReady, setConfirmReady] = useState(false);
  const [assessment, setAssessment] = useState<InterviewAssessment | null>(null);
  const [showOptimalReview, setShowOptimalReview] = useState(false);

  const phaseRef = useRef<InterviewPhase>(phase);
  const isWeighingRef = useRef<boolean>(isScaleWeighing);
  const lastActivityAtRef = useRef<number>(Date.now());
  const inactivityPromptedRef = useRef<boolean>(false);
  const elapsedRef = useRef<number>(0);
  const historyRef = useRef<WeighingRecord[]>(history);
  const moodTimeoutRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    isWeighingRef.current = isScaleWeighing;
  }, [isScaleWeighing]);
  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const leftCoins = useMemo(() => getCoinsAtLocation(coinLocations, 'left'), [coinLocations]);
  const rightCoins = useMemo(() => getCoinsAtLocation(coinLocations, 'right'), [coinLocations]);
  const optimalSteps = useMemo(
    () => engineRef.current.getOptimalWalkthrough(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assessment?.actualLighterCoin],
  );

  const scheduleMoodReturn = useCallback((nextMood: InterviewerMood, delayMs: number) => {
    if (moodTimeoutRef.current !== null) {
      window.clearTimeout(moodTimeoutRef.current);
    }
    moodTimeoutRef.current = window.setTimeout(() => {
      moodTimeoutRef.current = null;
      setMood(nextMood);
    }, delayMs);
  }, []);

  const speakLine = useCallback(
    (text: string, afterMood: InterviewerMood = 'idle', onDone?: () => void) => {
      setDialogueText(text);
      if (moodTimeoutRef.current !== null) {
        window.clearTimeout(moodTimeoutRef.current);
        moodTimeoutRef.current = null;
      }
      audioRef.current?.speak(text, {
        onStart: () => setMood('speaking'),
        onEnd: () => {
          setMood(afterMood);
          onDone?.();
        },
      });
    },
    [],
  );

  const markActivity = useCallback(() => {
    lastActivityAtRef.current = Date.now();
    inactivityPromptedRef.current = false;
  }, []);

  const moveCoin = useCallback(
    (coinId: CoinId, destination: CoinLocation) => {
      if (phaseRef.current !== 'active' || isWeighingRef.current) return;
      markActivity();
      setScaleError(null);
      setLastOutcome(null);
      sceneRef.current?.resetScaleLevel();
      setCoinLocations((prev) => {
        if (prev[coinId] === destination) return prev;
        return { ...prev, [coinId]: destination };
      });
      setMood('observing');
      scheduleMoodReturn('idle', 2400);
    },
    [markActivity, scheduleMoodReturn],
  );

  // Mount Three.js scene once
  useEffect(() => {
    const audio = new InterviewAudioController();
    audioRef.current = audio;

    const host = canvasHostRef.current;
    if (!host) return;

    const scene = new InterviewSceneController(host, {
      onMoveCoin: (coinId, dest) => moveCoin(coinId, dest),
      onSelectCoin: (coinId) => {
        if (phaseRef.current !== 'active' || isWeighingRef.current) return;
        markActivity();
        setSelectedCoin(coinId);
        if (coinId !== null) setMood('observing');
      },
      onHoverActivity: (active) => {
        if (phaseRef.current !== 'active' || isWeighingRef.current) return;
        if (active) {
          markActivity();
          setMood('observing');
        }
      },
      onWeighAnimationComplete: (outcome) => {
        setIsScaleWeighing(false);
        setLastOutcome(outcome);
        setMood('writing');
        scheduleMoodReturn('idle', 2000);
        window.setTimeout(() => {
          if (phaseRef.current === 'active') {
            setDialogueNote(null);
            speakLine(POST_WEIGH_DIALOGUE, 'thinking');
          }
        }, 1600);
      },
      onCoinSound: (onMetal) => audio.playCoinClink(onMetal),
      onSettleSound: (balanced) => audio.playScaleSettle(balanced),
    });

    sceneRef.current = scene;

    return () => {
      if (moodTimeoutRef.current !== null) window.clearTimeout(moodTimeoutRef.current);
      scene.dispose();
      sceneRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, [markActivity, moveCoin, scheduleMoodReturn, speakLine]);

  useEffect(() => {
    sceneRef.current?.setCoinLocations(coinLocations);
  }, [coinLocations]);
  useEffect(() => {
    sceneRef.current?.setSelectedCoin(selectedCoin);
  }, [selectedCoin]);
  useEffect(() => {
    sceneRef.current?.setMood(mood);
  }, [mood]);
  useEffect(() => {
    sceneRef.current?.setInteractiveEnabled(phase === 'active' && !isScaleWeighing);
  }, [phase, isScaleWeighing]);
  useEffect(() => {
    sceneRef.current?.setElapsedSeconds(elapsedSeconds);
  }, [elapsedSeconds]);
  useEffect(() => {
    sceneRef.current?.setCameraPreset(cameraPreset);
  }, [cameraPreset]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (phase !== 'active' && phase !== 'submitting') return;

    const timerId = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        audioRef.current?.playClockTick(next % 2 === 0);
        return next;
      });

      if (
        phaseRef.current === 'active' &&
        !isWeighingRef.current &&
        !inactivityPromptedRef.current &&
        Date.now() - lastActivityAtRef.current > 30000
      ) {
        inactivityPromptedRef.current = true;
        setDialogueNote(null);
        speakLine(INACTIVITY_DIALOGUE, 'thinking');
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [phase, speakLine]);

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Gracefully continue without fullscreen.
    }
  };

  const handleEnterInterview = async () => {
    audioRef.current?.unlock();
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Continue seamlessly if rejected.
    }

    setPhase('greeting');
    setDialogueNote(null);
    speakLine(INTRO_DIALOGUE, 'thinking', () => {
      setPhase((c) => (c === 'greeting' ? 'prediction' : c));
    });
    window.setTimeout(() => {
      setPhase((c) => (c === 'greeting' ? 'prediction' : c));
    }, 1000);
  };

  const handleConfirmPrediction = (e?: React.FormEvent) => {
    e?.preventDefault();
    const parsed = Number.parseInt(predictionDraft.trim(), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 20) {
      setPredictionError('Enter 1–20');
      return;
    }

    setPredictionError(null);
    setPredictedWeighings(parsed);
    setPhase('active');
    setElapsedSeconds(0);
    markActivity();
    setDialogueNote(`Your predicted number of weighings: ${parsed}.`);
    speakLine(APPROACH_DIALOGUE, 'nodding', () => scheduleMoodReturn('idle', 900));
  };

  const handleWeigh = () => {
    if (phase !== 'active' || isScaleWeighing) return;
    markActivity();
    setSelectedCoin(null);

    const nextIndex = history.length + 1;
    const result = engineRef.current.performWeighing(
      leftCoins,
      rightCoins,
      nextIndex,
      elapsedSeconds,
    );

    if (!result.ok) {
      setScaleError(result.reason);
      return;
    }

    setScaleError(null);
    setLastOutcome(null);
    setIsScaleWeighing(true);
    setMood('observing');
    setHistory((prev) => [...prev, result.record]);
    sceneRef.current?.triggerWeighing(result.record.outcome);
  };

  const handleClearPans = () => {
    if (phase !== 'active' || isScaleWeighing) return;
    markActivity();
    setScaleError(null);
    setLastOutcome(null);
    setSelectedCoin(null);
    setCoinLocations(createInitialCoinLocations());
    sceneRef.current?.resetScaleLevel();
    audioRef.current?.playCoinClink(false);
  };

  const handleRequestGuidance = () => {
    if (phase !== 'active') return;
    markActivity();
    setDialogueNote(null);
    speakLine(GUIDANCE_DIALOGUE, 'thinking');
  };

  const handleOpenSubmit = () => {
    if (phase !== 'active' || isScaleWeighing) return;
    markActivity();
    setScaleError(null);
    const parsed = Number.parseInt(answerDraft.trim(), 10);
    if (parsed >= 1 && parsed <= 9) {
      setAnswerCoin(parsed as CoinId);
    }
    setConfirmReady(false);
    setPhase('submitting');
    setDialogueNote(null);
    speakLine(SUBMIT_PROMPT_DIALOGUE, 'observing');
  };

  const handleCancelSubmit = () => {
    if (phase !== 'submitting') return;
    markActivity();
    setConfirmReady(false);
    setPhase('active');
    setMood('idle');
  };

  const handleFinalSubmit = () => {
    if (phase !== 'submitting' || answerCoin === null || !confirmReady || predictedWeighings === null) {
      return;
    }

    const result = engineRef.current.evaluate({
      selectedCoin: answerCoin,
      predictedWeighings,
      history: historyRef.current,
      elapsedSeconds: elapsedRef.current,
      reasoning,
    });

    setAssessment(result);
    setPhase('feedback');
    setDialogueNote(null);
    setCameraPreset('room');
    sceneRef.current?.setInteractiveEnabled(false);

    speakLine(result.feedbackLine, result.isOptimalStrategy ? 'nodding' : 'idle');
    onCompleteRef.current?.(result);
  };

  const handleRestartInterview = () => {
    audioRef.current?.cancelSpeech();
    engineRef.current = new NineCoinsSessionEngine(fixedLighterCoin);
    setCoinLocations(createInitialCoinLocations());
    sceneRef.current?.resetScaleLevel();
    setSelectedCoin(null);
    setHistory([]);
    setPredictedWeighings(null);
    setPredictionDraft('');
    setPredictionError(null);
    setAnswerDraft('');
    setLastOutcome(null);
    setIsScaleWeighing(false);
    setScaleError(null);
    setElapsedSeconds(0);
    setAnswerCoin(null);
    setReasoning('');
    setConfirmReady(false);
    setAssessment(null);
    setShowOptimalReview(false);
    setLogCollapsed(false);
    setDialogueNote(null);
    setCameraPreset('room');
    setPhase('greeting');
    speakLine(INTRO_DIALOGUE, 'thinking', () => {
      setPhase((c) => (c === 'greeting' ? 'prediction' : c));
    });
    window.setTimeout(() => {
      setPhase((c) => (c === 'greeting' ? 'prediction' : c));
    }, 1000);
  };

  const toggleVoiceMute = () => {
    const next = !voiceMuted;
    setVoiceMuted(next);
    audioRef.current?.setVoiceMuted(next);
  };

  const toggleClockMute = () => {
    const next = !clockMuted;
    setClockMuted(next);
    audioRef.current?.setClockMuted(next);
  };

  const handleReplayDialogue = () => {
    if (!dialogueText) return;
    audioRef.current?.replay({
      onStart: () => setMood('speaking'),
      onEnd: () => setMood('idle'),
    });
  };

  const overTarget = elapsedSeconds > TARGET_DURATION_SECONDS;
  const exceededPrediction = predictedWeighings !== null && history.length > predictedWeighings;
  const inlineAnswerValid = (() => {
    const n = Number.parseInt(answerDraft.trim(), 10);
    return Number.isFinite(n) && n >= 1 && n <= 9;
  })();

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#09101B] text-[#EEF3F9] select-none">
      {/* Dedicated isolated 3D WebGL viewport */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 w-full h-full"
        aria-label="3D Nine Coins Interview Room"
      />

      {/* TOP BAR matching reference composition */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-6 pt-3.5 gap-3">
        {/* Brand Zone */}
        <div className="pointer-events-auto flex items-center gap-2.5 shrink-0">
          <PatternifyMark />
          <div className="leading-tight">
            <div className="text-[15px] font-bold tracking-tight whitespace-nowrap">
              <span className="text-[#F8FAFC]">Patternify</span>{' '}
              <span className="text-[#F59E0B]">Lab</span>
            </div>
            <div className="text-[11px] font-medium text-[#A8B8CB] whitespace-nowrap">
              Interview Studio
            </div>
          </div>
        </div>

        {/* Center Title Plaque */}
        <div className="hidden md:flex hud-panel rounded-lg px-5 py-2 items-center gap-2.5 pointer-events-auto">
          <Scale className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
          <span className="text-sm font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap">
            Nine Coins Challenge
          </span>
        </div>

        {/* Right Controls: Timer + Audio + Camera + Fullscreen */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {phase !== 'intro' && (
            <div
              className="hud-panel-timer rounded-lg px-3.5 py-1.5 flex items-center gap-2"
              title="Suggested target: 2:00 (continues past target)"
            >
              <Timer className="w-4 h-4 text-[#F87171] shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums text-[15px] font-semibold tracking-wide text-[#FCA5A5]">
                {formatTimer(elapsedSeconds)}
              </span>
              {overTarget && (
                <span className="text-[10px] font-medium text-[#FCD34D] hidden sm:inline">
                  +target
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setCameraPreset((p) => (p === 'room' ? 'table' : 'room'))}
            className="hud-btn-icon hidden sm:flex items-center justify-center w-9 h-9 rounded-full text-[#DCE8F5] transition-all cursor-pointer"
            title={cameraPreset === 'room' ? 'Focus on table & coins' : 'Return to room view'}
            aria-label={cameraPreset === 'room' ? 'Focus on table & coins' : 'Return to room view'}
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleVoiceMute}
            className="hud-btn-icon flex items-center justify-center w-9 h-9 rounded-full text-[#F1F5F9] transition-all cursor-pointer"
            title={voiceMuted ? 'Unmute interviewer voice' : 'Mute interviewer voice'}
            aria-label={voiceMuted ? 'Unmute interviewer voice' : 'Mute interviewer voice'}
          >
            {voiceMuted ? (
              <VolumeX className="w-4 h-4 text-[#94A3B8]" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          {phase !== 'intro' && (
            <button
              type="button"
              onClick={toggleClockMute}
              className="hud-btn-icon hidden sm:flex items-center justify-center w-9 h-9 rounded-full text-[10px] font-mono font-semibold transition-all cursor-pointer"
              title={clockMuted ? 'Unmute clock tick' : 'Mute clock tick'}
              aria-label={clockMuted ? 'Unmute clock tick' : 'Mute clock tick'}
            >
              <span className={clockMuted ? 'text-[#64748B]' : 'text-[#38BDF8]'}>
                {clockMuted ? 'TK×' : 'TK'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="hud-btn-icon flex items-center justify-center w-9 h-9 rounded-full text-[#F1F5F9] transition-all cursor-pointer"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* INTERVIEWER SPEECH BUBBLE (upper left-center pointing toward the stickman!) */}
      {phase !== 'intro' && dialogueText && (
        <aside
          className="pointer-events-auto fixed top-[68px] left-[min(27vw,310px)] max-md:left-4 z-20 w-[min(410px,calc(100vw-2rem))]"
          aria-live="polite"
        >
          <div className="relative">
            {/* Amber Interviewer Tab */}
            <div className="inline-flex items-center gap-1.5 rounded-t-md bg-gradient-to-r from-[#EA580C] to-[#F59E0B] px-3 py-0.5 text-[11px] font-semibold text-white ml-2 shadow-[0_0_12px_rgba(245,158,11,0.35)]">
              Interviewer
            </div>
            <div className="hud-panel hud-speech-tail relative rounded-xl rounded-tl-sm px-4 py-3">
              <div className="flex items-start gap-2.5">
                <Volume2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-1" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] leading-snug text-[#F1F5F9] whitespace-pre-line">
                    {dialogueText}
                  </p>
                  {dialogueNote && (
                    <p className="mt-2 pt-1.5 border-t border-[#38BDF8]/25 text-[11.5px] font-semibold text-[#7DD3FC]">
                      {dialogueNote}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleReplayDialogue}
                  className="text-[#94A3B8] hover:text-[#38BDF8] transition-colors shrink-0 mt-0.5 cursor-pointer"
                  title="Replay line"
                  aria-label="Replay spoken line"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* LEFT FLANK PANELS: Objective & Your Plan */}
      {phase !== 'intro' && (
        <aside className="pointer-events-auto hidden lg:flex fixed left-5 top-[38%] -translate-y-1/2 z-20 flex-col gap-3 w-[198px]">
          {/* Objective Card */}
          <div className="hud-panel rounded-xl px-4 py-3.5">
            <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-white/10">
              <Target className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <h2 className="text-[13px] font-semibold text-[#F8FAFC]">Objective</h2>
            </div>
            <ul className="space-y-1.5 text-[11.5px] text-[#CBD5E1]">
              <li className="flex items-center gap-2">
                <span className="text-[#38BDF8]" aria-hidden="true">›</span>
                <span>Find the lighter coin</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#38BDF8]" aria-hidden="true">›</span>
                <span>Use minimum weighings</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-[#38BDF8]" aria-hidden="true">›</span>
                <span>Plan and reason</span>
              </li>
            </ul>
          </div>

          {/* Your Plan Card */}
          <div className="hud-panel rounded-xl px-4 py-3.5">
            <div className="flex items-center gap-2 mb-2.5 pb-2 border-b border-white/10">
              <Pencil className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <h2 className="text-[13px] font-semibold text-[#F8FAFC]">Your Plan</h2>
            </div>

            {phase === 'greeting' || phase === 'prediction' ? (
              <form onSubmit={handleConfirmPrediction} className="space-y-2.5">
                <label
                  htmlFor="predicted-plan-input"
                  className="block text-[11.5px] text-[#CBD5E1]"
                >
                  Predicted weighings:
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="predicted-plan-input"
                    type="number"
                    min={1}
                    max={20}
                    step={1}
                    inputMode="numeric"
                    value={predictionDraft}
                    onChange={(e) => {
                      setPredictionDraft(e.target.value);
                      setPredictionError(null);
                    }}
                    placeholder="?"
                    className="w-full rounded-md border border-[#38BDF8]/40 bg-[#0A1320] px-2.5 py-1.5 text-center font-mono tabular-nums text-sm text-[#F8FAFC]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-[#38BDF8] px-2.5 py-1.5 text-xs font-semibold text-[#081320] hover:bg-[#7DD3FC] transition-colors shrink-0 cursor-pointer"
                  >
                    Set
                  </button>
                </div>
                {predictionError && (
                  <p className="text-[11px] text-[#FCA5A5]">{predictionError}</p>
                )}
              </form>
            ) : (
              <div className="space-y-2 text-[11.5px]">
                <div className="flex items-center justify-between text-[#CBD5E1]">
                  <span>Predicted:</span>
                  <span className="font-mono tabular-nums font-semibold text-[#F8FAFC] bg-[#0B1421] border border-white/15 rounded px-2 py-0.5">
                    {predictedWeighings ?? '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#CBD5E1]">
                  <span>Weighings used:</span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      exceededPrediction ? 'text-[#FBBF24]' : 'text-[#7DD3FC]'
                    }`}
                  >
                    {history.length}
                  </span>
                </div>
                {exceededPrediction && (
                  <p className="text-[10.5px] text-[#FCD34D] leading-snug pt-1">
                    Exceeded planned count. You may continue.
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* RIGHT FLANK: Collapsible Weighing Log Card */}
      {phase !== 'intro' && (
        <aside className="pointer-events-auto hidden md:block fixed right-5 top-[72px] z-20 w-[262px]">
          <div className="hud-panel rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setLogCollapsed((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 border-b border-white/10 hover:bg-white/[0.03] transition-colors cursor-pointer"
              aria-expanded={!logCollapsed}
            >
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span className="text-[13px] font-semibold text-[#F8FAFC]">Weighing Log</span>
              </div>
              {logCollapsed ? (
                <ChevronDown className="w-4 h-4 text-[#94A3B8]" />
              ) : (
                <ChevronUp className="w-4 h-4 text-[#94A3B8]" />
              )}
            </button>

            {!logCollapsed && (
              <div className="hud-scroll max-h-[240px] overflow-y-auto px-3.5 py-3 space-y-2.5">
                {history.length === 0 ? (
                  <p className="text-[11.5px] text-[#94A3B8] leading-relaxed">
                    No comparisons yet. Place coins on both pans and press Weigh.
                  </p>
                ) : (
                  history.map((rec) => (
                    <div
                      key={rec.index}
                      className="flex items-start gap-2.5 pb-2.5 border-b border-white/10 last:border-b-0 last:pb-0"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#1C2A3D] border border-white/20 flex items-center justify-center text-[11px] font-mono tabular-nums font-semibold text-[#F8FAFC] shrink-0">
                        #{rec.index}
                      </span>
                      <div className="min-w-0 flex-1 text-[11.5px] leading-snug">
                        <div className="flex items-center justify-between gap-2 text-[#E2E8F0] font-mono tabular-nums">
                          <span>L: {rec.leftCoins.join(', ')}</span>
                          <span>R: {rec.rightCoins.join(', ')}</span>
                        </div>
                        <p
                          className={`mt-1 font-medium ${
                            rec.outcome === 'balanced'
                              ? 'text-[#4ADE80]'
                              : 'text-[#FBBF24]'
                          }`}
                        >
                          Result: {formatOutcomeShort(rec.outcome)}
                          {rec.outcome === 'balanced' ? ' ✓' : ' •'}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Compact mobile prediction input (when left sidebar is hidden on small screens) */}
      {(phase === 'greeting' || phase === 'prediction') && (
        <div className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-20 w-[min(420px,calc(100vw-2rem))]">
          <form onSubmit={handleConfirmPrediction} className="hud-panel rounded-xl px-4 py-3.5 flex flex-col gap-2.5">
            <label htmlFor="mobile-plan-input" className="text-xs font-medium text-[#E2E8F0]">
              How many weighings do you think you will need?
            </label>
            <div className="flex items-center gap-2">
              <input
                id="mobile-plan-input"
                type="number"
                min={1}
                max={20}
                step={1}
                inputMode="numeric"
                value={predictionDraft}
                onChange={(e) => {
                  setPredictionDraft(e.target.value);
                  setPredictionError(null);
                }}
                placeholder="Enter number"
                className="flex-1 rounded-md border border-[#38BDF8]/40 bg-[#0A1320] px-3 py-2 text-sm font-mono tabular-nums text-[#F8FAFC]"
              />
              <button
                type="submit"
                className="rounded-md bg-[#38BDF8] px-4 py-2 text-xs font-semibold text-[#081320] cursor-pointer"
              >
                Confirm
              </button>
            </div>
            {predictionError && <p className="text-xs text-[#FCA5A5]">{predictionError}</p>}
          </form>
        </div>
      )}

      {/* INTRO OVERLAY */}
      {phase === 'intro' && (
        <div className="fixed inset-0 z-30 flex items-end justify-center pb-12 px-5 pointer-events-none">
          <div className="pointer-events-auto hud-panel rounded-2xl px-7 py-6 max-w-md w-full text-center">
            <div className="flex justify-center mb-3">
              <PatternifyMark />
            </div>
            <p className="text-xs font-medium text-[#93C5FD] mb-1">
              Patternify Lab · Interview Studio
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC] mb-2 text-balance">
              Nine Coins Challenge
            </h1>
            <p className="text-[13.5px] text-[#CBD5E1] leading-relaxed mb-5">
              One of the nine golden coins is lighter than the others. Step into the interview room
              and find it using the minimum possible number of weighings.
            </p>
            <button
              type="button"
              onClick={handleEnterInterview}
              className="hud-weigh-btn w-full py-2.5 px-6 rounded-full text-sm font-semibold text-[#F8FAFC] transition-all cursor-pointer"
            >
              Enter Interview
            </button>
          </div>
        </div>
      )}

      {/* FLOATING RESULT / PLACEMENT BANNER above the front coin tray */}
      {phase === 'active' && (lastOutcome || scaleError || selectedCoin !== null) && (
        <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
          {scaleError ? (
            <div className="hud-panel-timer rounded-lg px-4 py-1.5 text-xs font-medium text-[#FCA5A5] whitespace-nowrap">
              {scaleError}
            </div>
          ) : lastOutcome ? (
            <div className="hud-panel-cyan rounded-lg px-5 py-2 flex items-center gap-2.5 whitespace-nowrap">
              <Scale className="w-4 h-4 text-[#7DD3FC]" aria-hidden="true" />
              <span className="text-sm font-semibold text-[#F0F9FF]">
                {formatOutcomeLabel(lastOutcome).replace(/\.$/, '')}
              </span>
            </div>
          ) : selectedCoin !== null ? (
            <div className="hud-panel-cyan rounded-lg px-4 py-1.5 flex items-center gap-3 text-xs whitespace-nowrap">
              <span className="font-semibold text-[#F0F9FF]">Coin {selectedCoin}:</span>
              <button
                type="button"
                onClick={() => {
                  moveCoin(selectedCoin, 'left');
                  setSelectedCoin(null);
                  audioRef.current?.playCoinClink(true);
                }}
                className="font-semibold text-[#7DD3FC] hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Left pan
              </button>
              <span className="text-white/30" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  moveCoin(selectedCoin, 'right');
                  setSelectedCoin(null);
                  audioRef.current?.playCoinClink(true);
                }}
                className="font-semibold text-[#7DD3FC] hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Right pan
              </button>
              <span className="text-white/30" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  moveCoin(selectedCoin, 'table');
                  setSelectedCoin(null);
                  audioRef.current?.playCoinClink(false);
                }}
                className="font-medium text-[#CBD5E1] hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Return
              </button>
            </div>
          ) : null}
        </div>
      )}

      {/* BOTTOM COMMAND BAR matching reference layout */}
      {phase === 'active' && (
        <div className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-20 w-[min(860px,calc(100vw-1.5rem))]">
          <div className="hud-panel rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
            {/* Left cluster: Clear Pans + Guidance */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearPans}
                disabled={isScaleWeighing || (leftCoins.length === 0 && rightCoins.length === 0)}
                className="rounded-full border border-white/25 bg-[#16202F] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-white/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Pans</span>
              </button>

              <button
                type="button"
                onClick={handleRequestGuidance}
                className="hud-btn-icon w-8 h-8 rounded-full flex items-center justify-center text-[#94A3B8] hover:text-[#38BDF8] transition-all cursor-pointer"
                title="Request interviewer guidance"
                aria-label="Request interviewer guidance"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>

            {/* Center HERO Weigh button */}
            <button
              type="button"
              onClick={handleWeigh}
              disabled={isScaleWeighing}
              className="hud-weigh-btn rounded-full px-8 py-2.5 text-[15px] font-semibold text-[#F8FAFC] disabled:opacity-55 disabled:cursor-not-allowed transition-all flex items-center gap-2.5 whitespace-nowrap cursor-pointer"
            >
              <Scale className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
              <span>{isScaleWeighing ? 'Weighing…' : 'Weigh'}</span>
            </button>

            {/* Right cluster: Answer: Coin No. [1-9] + Submit */}
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="inline-answer-coin"
                className="text-xs font-medium text-[#CBD5E1] whitespace-nowrap"
              >
                Answer: Coin No.
              </label>
              <input
                id="inline-answer-coin"
                type="number"
                min={1}
                max={9}
                step={1}
                inputMode="numeric"
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                placeholder="1–9"
                className="w-14 rounded-md border border-white/25 bg-[#0A121E] px-2 py-1.5 text-center text-xs font-mono tabular-nums text-[#F8FAFC] placeholder:text-[#64748B]"
              />
              <button
                type="button"
                onClick={handleOpenSubmit}
                disabled={isScaleWeighing}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  inlineAnswerValid
                    ? 'bg-[#22C55E] text-[#052E16] hover:bg-[#4ADE80]'
                    : 'bg-white/15 text-[#E2E8F0] hover:bg-white/25 border border-white/20'
                }`}
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Submit</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINAL ANSWER SUBMISSION CONFIRMATION MODAL */}
      {phase === 'submitting' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
          <div className="hud-panel rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-[#F8FAFC] mb-1">
              Which coin do you believe is lighter?
            </h2>
            <p className="text-xs text-[#94A3B8] mb-4">
              Select one coin below. Final submissions cannot be changed.
            </p>

            <div className="grid grid-cols-9 gap-1.5 mb-4">
              {ALL_COINS.map((cid) => {
                const chosen = answerCoin === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      setAnswerCoin(cid);
                      setAnswerDraft(String(cid));
                      setConfirmReady(false);
                    }}
                    className={`h-10 rounded-md text-sm font-mono tabular-nums font-bold transition-all cursor-pointer ${
                      chosen
                        ? 'bg-[#F59E0B] text-[#111827] ring-2 ring-[#7DD3FC]'
                        : 'bg-[#0E1826] border border-white/20 text-[#E2E8F0] hover:border-[#38BDF8]'
                    }`}
                  >
                    {cid}
                  </button>
                );
              })}
            </div>

            {answerCoin !== null && (
              <div className="mb-4 rounded-lg bg-[#0A1320] border border-[#38BDF8]/35 px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs text-[#94A3B8]">Selected coin</span>
                <span className="text-lg font-mono tabular-nums font-bold text-[#FCD34D]">
                  Coin {answerCoin}
                </span>
              </div>
            )}

            <label className="block mb-4">
              <span className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                Brief reasoning (optional)
              </span>
              <textarea
                rows={3}
                value={reasoning}
                onChange={(e) => setReasoning(e.target.value)}
                placeholder="Explain how your weighings isolated this coin..."
                className="w-full rounded-lg border border-white/20 bg-[#0A1320] px-3 py-2 text-xs text-[#F1F5F9] placeholder:text-[#64748B] resize-none"
              />
            </label>

            {answerCoin !== null && (
              <label className="flex items-start gap-2.5 mb-5 text-xs text-[#E2E8F0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmReady}
                  onChange={(e) => setConfirmReady(e.target.checked)}
                  className="mt-0.5 accent-[#38BDF8]"
                />
                <span>
                  I confirm Coin {answerCoin} as my final answer and understand no further guesses
                  are allowed.
                </span>
              </label>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelSubmit}
                className="rounded-full border border-white/25 bg-[#16202F] px-4 py-2 text-xs font-medium text-[#E2E8F0] hover:bg-[#1E2C40] transition-colors cursor-pointer"
              >
                Return to Scale
              </button>
              <button
                type="button"
                disabled={answerCoin === null || !confirmReady}
                onClick={handleFinalSubmit}
                className="hud-weigh-btn rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                Confirm Final Answer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINAL ASSESSMENT PANEL */}
      {phase === 'feedback' && assessment && (
        <div className="fixed bottom-5 right-5 z-30 w-[min(430px,calc(100vw-2.5rem))] max-h-[calc(100vh-5.5rem)] overflow-y-auto hud-scroll hud-panel rounded-2xl p-5">
          <div className="flex items-baseline justify-between gap-3 mb-3 pb-3 border-b border-white/10">
            <div>
              <p className="text-[11px] text-[#93C5FD]">Interview Assessment</p>
              <h2 className="text-lg font-semibold text-[#F8FAFC]">
                {assessment.isOptimalStrategy
                  ? 'Optimal Solution'
                  : assessment.classification === 'lucky_guess'
                    ? 'Correct (Not Uniquely Proven)'
                    : assessment.isCorrect
                      ? 'Correct Answer'
                      : 'Incorrect Answer'}
              </h2>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#CBD5E1]">
              {formatTimer(assessment.elapsedSeconds)}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs mb-4">
            <div>
              <dt className="text-[#94A3B8]">Selected coin</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#F8FAFC]">
                Coin {assessment.selectedCoin}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Actual lighter coin</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#FCD34D]">
                Coin {assessment.actualLighterCoin}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Predicted weighings</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#F8FAFC]">
                {assessment.predictedWeighings}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Actual weighings</dt>
              <dd
                className={`font-mono tabular-nums font-semibold ${
                  assessment.exceededPrediction ? 'text-[#FBBF24]' : 'text-[#F8FAFC]'
                }`}
              >
                {assessment.actualWeighings}
                {assessment.exceededPrediction ? ' (exceeded plan)' : ''}
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Minimum guaranteed</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#7DD3FC]">
                {MINIMUM_WEIGHINGS} weighings
              </dd>
            </div>
            <div>
              <dt className="text-[#94A3B8]">Logical proof</dt>
              <dd
                className={`font-medium ${
                  assessment.uniquelyEstablished ? 'text-[#4ADE80]' : 'text-[#FBBF24]'
                }`}
              >
                {assessment.uniquelyEstablished
                  ? 'Uniquely established'
                  : `Unproven (${assessment.remainingSuspectCount} left)`}
              </dd>
            </div>
          </dl>

          {assessment.reasoning && (
            <div className="mb-4 rounded-lg bg-[#0A1320] border border-white/10 px-3 py-2 text-xs text-[#CBD5E1]">
              <span className="font-semibold text-[#F8FAFC]">Your reasoning: </span>
              {assessment.reasoning}
            </div>
          )}

          {showOptimalReview && (
            <div className="mb-4 pt-3 border-t border-white/10 space-y-2.5">
              <p className="text-xs font-semibold text-[#7DD3FC]">
                Optimal 2-Weighing Strategy
              </p>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Each weighing has 3 possible outcomes (left lighter, right lighter, balanced). Two
                weighings distinguish up to 3 × 3 = 9 coins.
              </p>
              {optimalSteps.map((st) => (
                <div
                  key={st.step}
                  className="rounded-lg bg-[#0A1320] border border-[#38BDF8]/25 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F8FAFC]">
                      Weighing {st.step}: {st.title}
                    </span>
                    <span className="font-medium text-[#7DD3FC] whitespace-nowrap">
                      {st.outcomeLabel}
                    </span>
                  </div>
                  <p className="text-[#94A3B8] font-mono tabular-nums">
                    [{st.leftCoins.join(', ')}] vs [{st.rightCoins.join(', ')}] · Set aside [
                    {st.unweighedCoins.join(', ')}]
                  </p>
                  <p className="text-[#CBD5E1] leading-relaxed">{st.explanation}</p>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowOptimalReview((v) => !v)}
              className="flex-1 rounded-full border border-[#38BDF8]/45 bg-[#0D1A2B] px-3.5 py-2 text-xs font-semibold text-[#7DD3FC] hover:bg-[#132842] transition-colors whitespace-nowrap cursor-pointer"
            >
              {showOptimalReview ? 'Hide Optimal Approach' : 'Review Optimal Approach'}
            </button>
            <button
              type="button"
              onClick={handleRestartInterview}
              className="hud-weigh-btn rounded-full px-4 py-2 text-xs font-semibold text-white transition-all whitespace-nowrap cursor-pointer"
            >
              New Interview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
