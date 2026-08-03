import React from 'react';
import { CircleGauge, Info, Lightbulb, ListChecks } from 'lucide-react';
import { GAME_LEVELS } from '../utils/gameConfig';
import type { GameMode } from '../utils/gameConfig';

interface GameInstructionsProps {
  level: number;
  gameMode: GameMode;
}

export const GameInstructions = ({ level, gameMode }: GameInstructionsProps) => {
  const levelConfig = GAME_LEVELS[level];
  
  const getLevelInstructions = () => {
    switch (level) {
      case 1:
        return (
          <>
            <li>Type the displayed letter using your left hand only</li>
            <li>Only letters on the left side of the keyboard are used: Q, W, E, R, T, A, S, D, F, G, Z, X, C, V, B</li>
          </>
        );
      case 2:
        return (
          <>
            <li>Type numbers and symbols using your left hand</li>
            <li>Numbers (1, 2, 3, 4, 5) and symbols (!, @, #, $, %)</li>
            <li>For symbols, hold SHIFT while pressing the corresponding number</li>
          </>
        );
      case 3:
        return (
          <>
            <li>Type letters from both sides of the keyboard</li>
            <li>Includes all letters from Level 1 plus: Y, U, I, O, P, H, J, K, L, N, M</li>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <section className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl sm:p-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">
            <Info className="h-4 w-4" aria-hidden="true" />
            Quick guide
          </div>
          <h2 className="text-2xl font-semibold text-white">How {gameMode === 'falling' ? 'Falling Keys' : `level ${level}`} works</h2>
        </div>
        <p className="max-w-md text-sm leading-6 text-slate-400">{levelConfig.description}</p>
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <ListChecks className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            Game rules
          </h3>
          <ul className="list-disc space-y-3 pl-5 text-sm leading-6 text-slate-400 marker:text-cyan-300">
            {gameMode === 'falling' ? (
              <>
                <li>Type each key before it crosses the danger line</li>
                <li>You have three lives; a missed falling key costs one life</li>
                <li>The round lasts 60 seconds or until all lives are gone</li>
              </>
            ) : (
              <>
                {getLevelInstructions()}
                <li>You have 60 seconds to achieve the highest score possible</li>
              </>
            )}
          </ul>
        </div>
        
        <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <CircleGauge className="h-4 w-4 text-violet-300" aria-hidden="true" />
            Scoring
          </h3>
          <ul className="list-disc space-y-3 pl-5 text-sm leading-6 text-slate-400 marker:text-violet-300">
            <li>{levelConfig.correctPoints} point{levelConfig.correctPoints > 1 ? 's' : ''} for each correct keystroke</li>
            <li>{levelConfig.incorrectPoints} points for each incorrect keystroke</li>
            <li>{gameMode === 'falling' ? 'Build combos to earn up to 3 bonus points per key' : 'The letter will turn red when you make a mistake'}</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-950/30 p-5">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
            <Lightbulb className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Pro tips
          </h3>
          <ul className="list-disc space-y-3 pl-5 text-sm leading-6 text-slate-400 marker:text-amber-300">
            <li>{gameMode === 'falling' ? 'Clear the lowest key first—it is closest to the danger line' : 'Position your hands properly on the keyboard for best results'}</li>
            <li>Focus on accuracy rather than speed to avoid penalties</li>
            <li>{gameMode === 'falling' ? 'Five correct keys in a row activates your first combo bonus' : 'Practice regularly to improve your typing skills'}</li>
          </ul>
        </div>
      </div>
    </section>
  );
};
