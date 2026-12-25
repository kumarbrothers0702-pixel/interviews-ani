/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Scale, Sigma } from 'lucide-react';
import { AptitudeStudio } from './aptitude/components/AptitudeStudio';
import { InterviewStudio } from './interview/components/InterviewStudio';
import { MathematicalStudio } from './mathematical';

type StudioMode = 'interview' | 'aptitude' | 'mathematical';

export default function App() {
  const [studio, setStudio] = useState<StudioMode>('interview');
  const [switcherOpen, setSwitcherOpen] = useState(false);

  if (studio === 'aptitude') {
    return (
      <AptitudeStudio
        onSwitchToInterview={() => setStudio('interview')}
        onSwitchToMathematical={() => setStudio('mathematical')}
      />
    );
  }

  if (studio === 'mathematical') {
    return (
      <MathematicalStudio
        onSwitchToInterview={() => setStudio('interview')}
        onSwitchToAptitude={() => setStudio('aptitude')}
      />
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      <InterviewStudio />

      {/* Collapsible workspace switcher kept unobtrusive at bottom-left */}
      <div className="fixed left-3 bottom-3 z-50 flex items-center">
        {switcherOpen ? (
          <div className="flex items-center gap-1 rounded-lg border border-slate-600/80 bg-[#0D1524]/95 p-1 shadow-xl">
            <button
              type="button"
              onClick={() => setStudio('interview')}
              className="flex items-center gap-1.5 rounded-md border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              <Scale className="h-3.5 w-3.5 text-cyan-300" />
              Interview Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setSwitcherOpen(false);
                setStudio('aptitude');
              }}
              className="flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400/60 hover:bg-amber-500/15 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              Aptitude Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setSwitcherOpen(false);
                setStudio('mathematical');
              }}
              className="flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-pink-400/60 hover:bg-pink-500/15 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Sigma className="h-3.5 w-3.5 text-pink-300" />
              Mathematical Studio
            </button>
            <button
              type="button"
              onClick={() => setSwitcherOpen(false)}
              title="Collapse studio switcher"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSwitcherOpen(true)}
            title="Switch between Interview, Aptitude, and Mathematical Studios"
            className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#0D1524]/92 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 shadow-lg hover:border-amber-300 hover:text-white transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Studios
            <ChevronRight className="h-3.5 w-3.5 opacity-80" />
          </button>
        )}
      </div>
    </div>
  );
}
