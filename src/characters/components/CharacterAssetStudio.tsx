import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import { ModularCharacterStudioController, StudioViewMode } from '../studioScene';
import {
  ASSET_PALETTE,
  CHARACTER_ACTIONS,
  CHARACTER_PRESETS,
  CharacterAction,
  CharacterPresetId,
} from '../types';

const SWATCHES = [
  { hex: ASSET_PALETTE.workerOrange, label: 'Orange' },
  { hex: ASSET_PALETTE.workerBlue, label: 'Blue' },
  { hex: ASSET_PALETTE.hardHatYellow, label: 'Amber' },
  { hex: ASSET_PALETTE.skinLight, label: 'Skin 1' },
  { hex: ASSET_PALETTE.skinWarm, label: 'Skin 2' },
  { hex: ASSET_PALETTE.skinSoft, label: 'Skin 3' },
  { hex: ASSET_PALETTE.skinTan, label: 'Skin 4' },
  { hex: ASSET_PALETTE.skinPeach, label: 'Skin 5' },
];

/**
 * Interactive Modular 3D Character & Construction Props Studio UI.
 * All controls live in one compact collapsible bottom dock so the 3D scene
 * stays unobstructed (no backdrop-filter over WebGL).
 */
export function CharacterAssetStudio() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ModularCharacterStudioController | null>(null);

  const [mode, setMode] = useState<StudioViewMode>('workyard');
  const [preset, setPreset] = useState<CharacterPresetId>('worker-orange');
  const [action, setAction] = useState<CharacterAction>('carry_brick');
  const [autoWork, setAutoWork] = useState(true);
  const [status, setStatus] = useState('Auto Workyard active');
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ctrl = new ModularCharacterStudioController(el, (msg) => setStatus(msg));
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, []);

  const switchMode = (next: StudioViewMode) => {
    setMode(next);
    controllerRef.current?.setViewMode(next);
  };

  const pickPreset = (next: CharacterPresetId) => {
    setPreset(next);
    if (mode !== 'character') {
      setMode('character');
      controllerRef.current?.setViewMode('character');
    }
    controllerRef.current?.setCharacterPreset(next);
  };

  const pickAction = (next: CharacterAction) => {
    setAction(next);
    if (mode !== 'character') {
      setMode('character');
      controllerRef.current?.setViewMode('character');
    }
    controllerRef.current?.setAction(next);
  };

  const toggleAutoWork = () => {
    const next = !autoWork;
    setAutoWork(next);
    controllerRef.current?.setAutoWork(next);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E1624]">
      <div ref={containerRef} className="h-full w-full" />

      {/* Top-left compact live state badge */}
      <div className="pointer-events-none absolute left-3 top-3 max-w-md rounded-lg border border-slate-700/80 bg-[#0E1626]/90 px-3 py-1.5 text-[11px] font-medium text-slate-100 shadow-lg">
        {status}
      </div>

      {/* Collapsible bottom control dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(96%,860px)] z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 flex items-center gap-1 rounded-t-md border border-slate-700/80 bg-[#0E1626]/92 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200 hover:text-white transition-colors"
        >
          {dockOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl border border-slate-700/80 bg-[#0E1626]/94 p-2.5 shadow-2xl space-y-2">
            {/* Row 1: View Modes + Auto Work / Turnaround + Palette Swatches */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-700/70 bg-[#0B1220] p-0.5">
                {(['workyard', 'character', 'showcase'] as StudioViewMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => switchMode(m)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      mode === m
                        ? 'bg-amber-500/25 text-amber-100 border border-amber-400/60'
                        : 'text-slate-300 hover:text-white border border-transparent'
                    }`}
                  >
                    {m === 'workyard' ? 'Auto Workyard' : m === 'character' ? 'Character Rig' : 'All Assets'}
                  </button>
                ))}
              </div>

              {mode === 'workyard' && (
                <button
                  type="button"
                  onClick={toggleAutoWork}
                  className="flex items-center gap-1.5 rounded-md border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-cyan-500/30 transition-colors"
                >
                  {autoWork ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {autoWork ? 'Pause Auto Work' : 'Resume Auto Work'}
                </button>
              )}

              {mode === 'character' && (
                <div className="flex items-center gap-1">
                  {[
                    { label: 'Front', rad: 0 },
                    { label: 'Right', rad: Math.PI / 2 },
                    { label: 'Back', rad: Math.PI },
                    { label: 'Left', rad: -Math.PI / 2 },
                  ].map((v) => (
                    <button
                      key={v.label}
                      type="button"
                      onClick={() => controllerRef.current?.setTurnaroundAngle(v.rad)}
                      className="rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors"
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Exact reference palette swatches */}
              <div className="hidden md:flex items-center gap-1">
                {SWATCHES.map((s) => (
                  <span
                    key={s.hex}
                    title={`${s.label} (${s.hex})`}
                    className="h-4 w-4 rounded border border-white/25"
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Row 2: 8 Character Presets */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Character
              </span>
              {CHARACTER_PRESETS.map((c) => {
                const active = mode === 'character' && preset === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => pickPreset(c.id)}
                    className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-amber-400/70 bg-amber-500/20 text-white'
                        : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.accentHex }} />
                    {c.label}
                  </button>
                );
              })}
            </div>

            {/* Row 3: 13 Procedural Actions */}
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Action
              </span>
              {CHARACTER_ACTIONS.map((a) => {
                const active = mode === 'character' && action === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    title={a.shortDesc}
                    onClick={() => pickAction(a.id)}
                    className={`rounded-md border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                      active
                        ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                        : 'border-slate-700/60 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
