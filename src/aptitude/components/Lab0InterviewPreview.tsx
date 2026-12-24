import { useEffect, useRef, useState } from 'react';
import { InterviewSceneController } from '../../interview/scene';
import { CameraPreset, CoinLocation, InterviewerMood, ScaleOutcome } from '../../interview/types';

const INITIAL_COINS: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9, CoinLocation> = {
  1: 'table',
  2: 'table',
  3: 'table',
  4: 'table',
  5: 'table',
  6: 'table',
  7: 'left',
  8: 'left',
  9: 'right',
};

const MOODS: InterviewerMood[] = ['idle', 'speaking', 'observing', 'thinking', 'nodding', 'writing'];

/**
 * Lightweight live 3D preview of the Interview Studio scene
 * (human stickman interviewer, ornate brass balance scale, 9 coins)
 * embedded directly inside the Aptitude Studio lab 0 viewport.
 */
export function Lab0InterviewPreview() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<InterviewSceneController | null>(null);
  const [mood, setMood] = useState<InterviewerMood>('speaking');
  const [preset, setPreset] = useState<CameraPreset>('room');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const controller = new InterviewSceneController(el, {
      onMoveCoin: () => {},
      onSelectCoin: () => {},
      onHoverActivity: () => {},
      onWeighAnimationComplete: () => {},
      onCoinSound: () => {},
      onSettleSound: () => {},
    });
    controller.setInteractiveEnabled(false);
    controller.setCoinLocations(INITIAL_COINS);
    controller.setMood('speaking');
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const handleMood = (next: InterviewerMood) => {
    setMood(next);
    controllerRef.current?.setMood(next);
  };

  const handleTilt = (outcome: ScaleOutcome) => {
    controllerRef.current?.triggerWeighing(outcome);
  };

  const handlePreset = (next: CameraPreset) => {
    setPreset(next);
    controllerRef.current?.setCameraPreset(next);
  };

  return (
    <div className="relative h-full w-full bg-[#09101B]">
      <div ref={containerRef} className="h-full w-full" />

      {/* Compact animation trigger strip at bottom-left */}
      <div className="absolute left-3 bottom-3 right-3 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0D1524]/92 p-1">
          <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            Human
          </span>
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => handleMood(m)}
              className={`rounded px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                mood === m
                  ? 'bg-amber-500/25 text-amber-100 border border-amber-400/60'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0D1524]/92 p-1">
          <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
            Scale
          </span>
          <button
            type="button"
            onClick={() => handleTilt('left_lighter')}
            className="rounded border border-transparent px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            Left Up
          </button>
          <button
            type="button"
            onClick={() => handleTilt('balanced')}
            className="rounded border border-transparent px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            Balance
          </button>
          <button
            type="button"
            onClick={() => handleTilt('right_lighter')}
            className="rounded border border-transparent px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            Right Up
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-slate-700/80 bg-[#0D1524]/92 p-1">
          <button
            type="button"
            onClick={() => handlePreset(preset === 'room' ? 'table' : 'room')}
            className="rounded border border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
          >
            View: {preset === 'room' ? 'Room' : 'Table'}
          </button>
        </div>
      </div>
    </div>
  );
}
