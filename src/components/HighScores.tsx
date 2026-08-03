import React from 'react';
import { Crown, Medal, RotateCw, Trophy } from 'lucide-react';
import { GAME_LEVELS } from '../utils/gameConfig';
import type { GameMode } from '../utils/gameConfig';

interface Score {
  name: string;
  level: number;
  score: number;
  created_at: string;
  game_mode: GameMode;
}

interface HighScoresProps {
  scores: Score[];
  currentLevel: number;
  isLoading: boolean;
  error: string;
  onRetry: () => void;
  gameMode: GameMode;
}

export const HighScores = ({ scores, currentLevel, isLoading, error, onRetry, gameMode }: HighScoresProps) => {
  const levelScores = scores.filter(score => score.level === currentLevel && score.game_mode === gameMode);

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  };

  return (
    <aside className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.055] shadow-2xl shadow-black/20 backdrop-blur-xl">
      <div className="border-b border-white/10 px-5 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-amber-300">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              Leaderboard
            </div>
            <h2 className="text-xl font-semibold text-white">Level {currentLevel} top ten</h2>
            <p className="mt-1 text-sm text-slate-400">{gameMode === 'falling' ? 'Falling Keys' : 'Focus Drill'} · {GAME_LEVELS[currentLevel].name}</p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400">All time</span>
        </div>
      </div>
      <div className="min-h-72 p-3 sm:p-4">
        {isLoading ? (
          <div className="space-y-2" aria-live="polite" aria-label="Loading high scores">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="h-[58px] animate-pulse rounded-2xl bg-white/[0.05]" />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-400/10 text-rose-300">
              <RotateCw className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="max-w-xs text-sm leading-6 text-rose-100">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Try Again
            </button>
          </div>
        ) : levelScores.length > 0 ? (
          <div className="space-y-1.5">
            {levelScores.map((score, index) => {
            const { date, time } = formatDateTime(score.created_at);
            return (
              <div
                key={`${score.name}-${score.created_at}-${index}`}
                className={`group flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition ${
                  index === 0
                    ? 'border-amber-300/20 bg-amber-300/[0.08]'
                    : 'border-transparent hover:border-white/10 hover:bg-white/[0.04]'
                }`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold ${
                  index === 0 ? 'bg-amber-300 text-slate-950' : 'bg-white/[0.07] text-slate-400'
                }`}>
                  {index === 0 ? <Crown className="h-4 w-4" aria-label="First place" /> : index < 3 ? <Medal className="h-4 w-4" aria-label={`Place ${index + 1}`} /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-100">{score.name}</span>
                  <span className="block text-[11px] text-slate-500">
                    {date} at {time}
                  </span>
                </span>
                <span className="font-mono text-base font-bold text-cyan-200">{score.score}</span>
              </div>
            );
            })}
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-amber-300/30 bg-amber-300/[0.07] text-amber-300">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="font-semibold text-white">The board is wide open</p>
            <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">Finish this level to claim the first spot.</p>
          </div>
        )}
      </div>
    </aside>
  );
};
