import React from 'react';
import { Check, LockKeyhole } from 'lucide-react';
import { GAME_LEVELS } from '../utils/gameConfig';

interface LevelSelectorProps {
  currentLevel: number;
  onLevelSelect: (level: number) => void;
  gameActive: boolean;
}

export const LevelSelector = ({ currentLevel, onLevelSelect, gameActive }: LevelSelectorProps) => {
  return (
    <div className="grid gap-3 md:grid-cols-3" aria-label="Choose a typing level">
      {Object.entries(GAME_LEVELS).map(([level, config]) => (
        <button
          type="button"
          key={level}
          onClick={() => !gameActive && onLevelSelect(Number(level))}
          className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
            currentLevel === Number(level)
              ? 'border-cyan-300/50 bg-cyan-300/[0.12] shadow-[0_12px_40px_-18px_rgba(34,211,238,0.75)]'
              : 'border-white/10 bg-white/[0.04] hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.07]'
          } ${gameActive ? 'cursor-not-allowed opacity-50' : ''}`}
          disabled={gameActive}
          aria-pressed={currentLevel === Number(level)}
        >
          <span className="flex items-center justify-between gap-3">
            <span className={`flex h-9 w-9 items-center justify-center rounded-xl font-mono text-sm font-bold ${
              currentLevel === Number(level) ? 'bg-cyan-300 text-slate-950' : 'bg-white/10 text-slate-300'
            }`}>
              0{level}
            </span>
            {gameActive ? (
              <LockKeyhole className="h-4 w-4 text-slate-500" aria-hidden="true" />
            ) : currentLevel === Number(level) ? (
              <Check className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            ) : null}
          </span>
          <span className="mt-4 block text-sm font-semibold text-white">{config.shortName}</span>
          <span className="mt-1 block text-xs leading-5 text-slate-400">{config.name}</span>
        </button>
      ))}
    </div>
  );
};
