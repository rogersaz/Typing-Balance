import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowRight, Clock3, Crosshair, Gamepad2, Gauge, Keyboard, Play, Sparkles, Target, Zap } from 'lucide-react';
import { supabase } from './utils/supabase';
import { HighScores } from './components/HighScores';
import { GameInstructions } from './components/GameInstructions';
import { LevelSelector } from './components/LevelSelector';
import { GameAudio } from './components/GameAudio';
import { GAME_LEVELS } from './utils/gameConfig';
import type { GameMode } from './utils/gameConfig';
import { FallingKeysGame } from './components/FallingKeysGame';

interface Score {
  name: string;
  level: number;
  score: number;
  created_at: string;
  game_mode: GameMode;
}

function App() {
  const [gameActive, setGameActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [currentKey, setCurrentKey] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  const [highScores, setHighScores] = useState<Score[]>([]);
  const [scoresLoading, setScoresLoading] = useState(true);
  const [scoresError, setScoresError] = useState('');
  const [submissionError, setSubmissionError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isError, setIsError] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [shiftPressed, setShiftPressed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>('focus');
  const [gameSession, setGameSession] = useState(0);
  const gameStartedAt = useRef<number | null>(null);

  // Update document title based on game state
  useEffect(() => {
    if (gameActive) {
      document.title = `Time: ${timeLeft}s | Score: ${score} - ${gameMode === 'falling' ? 'Falling Keys' : 'Typing Balance'}`;
    } else {
      document.title = 'Typing Balance - Improve Your Typing Skills';
    }
  }, [gameActive, gameMode, timeLeft, score]);

  const fetchHighScores = useCallback(async () => {
    setScoresLoading(true);
    setScoresError('');

    const { data, error } = await supabase
      .from('scores')
      .select('name, level, score, game_mode, created_at')
      .eq('level', currentLevel)
      .eq('game_mode', gameMode)
      .order('score', { ascending: false })
      .limit(10);
    
    if (error) {
      console.error('Error fetching scores:', error);
      setHighScores([]);
      setScoresError('High scores are temporarily unavailable. Please try again soon.');
      setScoresLoading(false);
      return;
    }
    
    setHighScores((data ?? []) as Score[]);
    setScoresLoading(false);
  }, [currentLevel, gameMode]);

  const finishGame = useCallback(() => {
    setGameActive(false);
    setShowNameInput(true);
  }, []);

  useEffect(() => {
    void fetchHighScores();
  }, [fetchHighScores]);

  useEffect(() => {
    if (gameActive && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0) {
      finishGame();
    }
  }, [finishGame, gameActive, timeLeft]);

  useEffect(() => {
    if (gameActive && gameMode === 'focus') {
      const levelConfig = GAME_LEVELS[currentLevel];
      setCurrentKey(levelConfig.keys[Math.floor(Math.random() * levelConfig.keys.length)]);
    }
  }, [gameActive, currentLevel, gameMode]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      setShiftPressed(true);
    }
  }, []);

  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Shift') {
      setShiftPressed(false);
    }
  }, []);

  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (!gameActive || gameMode !== 'focus') return;
    
    const levelConfig = GAME_LEVELS[currentLevel];
    const pressedKey = e.key;
    
    if (currentLevel === 2 && levelConfig.requiresShift.includes(currentKey)) {
      if (!shiftPressed) return;
    }

    if (pressedKey === currentKey) {
      setScore((prev) => prev + levelConfig.correctPoints);
      setIsError(false);
      setCurrentKey(levelConfig.keys[Math.floor(Math.random() * levelConfig.keys.length)]);
    } else if (levelConfig.keys.includes(pressedKey)) {
      setScore((prev) => Math.max(0, prev + levelConfig.incorrectPoints));
      setIsError(true);
    }
  }, [currentKey, currentLevel, gameActive, gameMode, shiftPressed]);

  useEffect(() => {
    window.addEventListener('keypress', handleKeyPress);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keypress', handleKeyPress);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyPress, handleKeyUp]);

  const startGame = () => {
    gameStartedAt.current = Date.now();
    setGameActive(true);
    setTimeLeft(60);
    setScore(0);
    setShowNameInput(false);
    setIsError(false);
    setSubmissionError('');
    setGameSession((previous) => previous + 1);
  };

  const handleScoreSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;

    const durationMs = gameStartedAt.current ? Date.now() - gameStartedAt.current : 0;
    setIsSubmitting(true);
    setSubmissionError('');

    const { error } = await supabase.functions.invoke('submit-score', {
      body: { name, level: currentLevel, score, game_mode: gameMode, duration_ms: durationMs },
    });

    if (error) {
      console.error('Error saving score:', error);
      setSubmissionError('Your score could not be saved. Please wait a moment and try again.');
      setIsSubmitting(false);
      return;
    }

    await fetchHighScores();
    gameStartedAt.current = null;
    setShowNameInput(false);
    setIsSubmitting(false);
  };

  const currentLevelConfig = GAME_LEVELS[currentLevel];
  const timeProgress = Math.max(0, (timeLeft / 60) * 100);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070b14] text-white selection:bg-cyan-300 selection:text-slate-950">
      <div className="pointer-events-none fixed inset-0" aria-hidden="true">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-cyan-400/[0.09] blur-[110px]" />
        <div className="absolute -right-48 top-1/3 h-[34rem] w-[34rem] rounded-full bg-violet-500/[0.1] blur-[120px]" />
        <div className="keyboard-grid absolute inset-0 opacity-30" />
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
          <a href="#main" className="group flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200 shadow-lg shadow-cyan-950/20 transition group-hover:scale-105">
              <Keyboard className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-bold tracking-tight text-white">Typing Balance</span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Keyboard training</span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-slate-400 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
              Ready to train
            </span>
            <GameAudio
              isPlaying={gameActive}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted(prev => !prev)}
            />
          </div>
        </header>

        <main id="main">
          <section className="grid gap-8 pb-8 pt-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(300px,0.7fr)] lg:items-end lg:pt-14">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.07] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-cyan-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Focused practice, measurable progress
              </div>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.02] tracking-[-0.045em] text-white sm:text-6xl lg:text-7xl">
                Train your fingers. <span className="text-gradient">Find your flow.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
                Fast, focused typing drills built to improve accuracy, rhythm, and keyboard confidence—one minute at a time.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { icon: Clock3, value: '60 sec', label: 'per round' },
                { icon: Target, value: '3 levels', label: 'to master' },
                { icon: Gauge, value: 'Live', label: 'scoreboard' },
              ].map(({ icon: Icon, value, label }) => (
                <div key={value} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur sm:p-4">
                  <Icon className="mb-4 h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span className="block text-sm font-bold text-white sm:text-base">{value}</span>
                  <span className="mt-1 block text-[11px] text-slate-500 sm:text-xs">{label}</span>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="level-heading" className="mb-5">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Choose your game</p>
                <h2 id="level-heading" className="mt-1 text-lg font-semibold text-white">Game mode and level</h2>
              </div>
              <p className="hidden text-sm text-slate-500 sm:block">Switch levels between rounds</p>
            </div>
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              {([
                { id: 'focus' as const, icon: Crosshair, name: 'Focus Drill', copy: 'One key at a time for pure accuracy' },
                { id: 'falling' as const, icon: Gamepad2, name: 'Falling Keys', copy: 'Beat the drop, protect your lives, build combos' },
              ]).map(({ id, icon: Icon, name, copy }) => {
                const selected = gameMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={gameActive}
                    onClick={() => setGameMode(id)}
                    aria-pressed={selected}
                    className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 ${selected ? 'border-cyan-300/40 bg-cyan-300/[0.1] shadow-[0_12px_30px_-20px_rgba(34,211,238,0.8)]' : 'border-white/10 bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.06]'}`}
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${selected ? 'bg-cyan-300 text-slate-950' : 'bg-white/[0.07] text-slate-300'}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-bold text-white">{name}</span>
                      <span className="mt-1 block text-xs text-slate-400">{copy}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <LevelSelector currentLevel={currentLevel} onLevelSelect={setCurrentLevel} gameActive={gameActive} />
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.75fr)]">
            <section className="overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.055] shadow-2xl shadow-black/30 backdrop-blur-xl" aria-label="Typing game">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-7">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-400/10 font-mono text-sm font-bold text-violet-200">0{currentLevel}</span>
                  <div>
                    <p className="text-sm font-semibold text-white">{gameMode === 'falling' ? 'Falling Keys' : currentLevelConfig.name}</p>
                    <p className="text-xs text-slate-500">{gameActive ? 'Round in progress' : showNameInput ? 'Round complete' : 'Ready when you are'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                  <Zap className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  +{currentLevelConfig.correctPoints} correct / {currentLevelConfig.incorrectPoints} miss{gameMode === 'falling' ? ' · combo bonus' : ''}
                </div>
              </div>

              {!gameActive && !showNameInput && (
                <div className="flex min-h-[390px] flex-col items-center justify-center px-6 py-12 text-center sm:min-h-[430px]">
                  <div className="keycap mb-7 flex h-28 w-28 items-center justify-center rounded-[28px] border border-white/15 bg-gradient-to-br from-white/[0.12] to-white/[0.035] shadow-[0_18px_0_rgba(2,6,23,0.85),0_30px_60px_-25px_rgba(34,211,238,0.35)]">
                    <Keyboard className="h-10 w-10 text-cyan-200" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">{gameMode === 'falling' ? 'Arcade mode' : `Level ${currentLevel}`}</p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">{gameMode === 'falling' ? 'Falling Keys' : currentLevelConfig.name}</h2>
                  <p className="mt-3 max-w-md text-sm leading-6 text-slate-400 sm:text-base">{gameMode === 'falling' ? 'Type each key before it reaches the danger line. You have three lives, and every five-key combo unlocks bonus points.' : currentLevelConfig.description}</p>
                  <button
                    type="button"
                    onClick={startGame}
                    className="group mt-8 inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-cyan-300 px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-[0_14px_35px_-12px_rgba(34,211,238,0.75)] transition hover:-translate-y-0.5 hover:bg-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                    Start 60-second round
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden="true" />
                  </button>
                  <p className="mt-4 text-xs text-slate-600">Your timer starts immediately</p>
                </div>
              )}

              {gameActive && (
                <div className="min-h-[390px] px-5 pb-7 pt-5 sm:min-h-[430px] sm:px-8">
                  <div className="mb-7 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4">
                      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> Time left
                      </span>
                      <span className="mt-2 block font-mono text-2xl font-bold text-white">{timeLeft}<span className="ml-1 text-sm text-slate-500">sec</span></span>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-4 text-right">
                      <span className="flex items-center justify-end gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Score <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="mt-2 block font-mono text-2xl font-bold text-cyan-200" aria-live="polite">{score}</span>
                    </div>
                  </div>

                  <div className="mb-10 h-1.5 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
                    <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 transition-[width] duration-1000 ease-linear" style={{ width: `${timeProgress}%` }} />
                  </div>

                  {gameMode === 'focus' ? <div className="flex flex-col items-center text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">Type this key</p>
                    <div key={currentKey} className={`key-pop mt-5 flex h-36 w-36 items-center justify-center rounded-[34px] border font-mono text-7xl font-black uppercase shadow-[0_20px_0_rgba(2,6,23,0.95),0_35px_70px_-30px_rgba(34,211,238,0.45)] transition-colors sm:h-40 sm:w-40 sm:text-8xl ${
                      isError
                        ? 'border-rose-400/50 bg-rose-400/15 text-rose-300'
                        : 'border-cyan-300/30 bg-gradient-to-br from-cyan-300/15 to-violet-400/10 text-white'
                    }`} aria-live="assertive">
                      {currentKey}
                    </div>
                    {currentLevel === 2 && GAME_LEVELS[2].requiresShift.includes(currentKey) ? (
                      <div className="mt-7 rounded-xl border border-amber-300/20 bg-amber-300/[0.08] px-4 py-2 text-sm font-semibold text-amber-200">
                        Hold Shift + {currentKey.replace(/[!@#$%]/g, (m) => ({ '!': '1', '@': '2', '#': '3', '$': '4', '%': '5' })[m])}
                      </div>
                    ) : (
                      <p className="mt-7 text-sm text-slate-500">Stay relaxed. Accuracy builds speed.</p>
                    )}
                  </div> : (
                    <FallingKeysGame
                      level={currentLevel}
                      sessionId={gameSession}
                      onScore={(points) => setScore((previous) => Math.max(0, previous + points))}
                      onGameOver={finishGame}
                    />
                  )}
                </div>
              )}

              {showNameInput && (
                <form onSubmit={handleScoreSubmit} className="flex min-h-[390px] flex-col items-center justify-center px-6 py-10 text-center sm:min-h-[430px] sm:px-10">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                    <Sparkles className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">Round complete</p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">Nice work.</h2>
                  <p className="mt-2 text-slate-400">You finished {gameMode === 'falling' ? 'Falling Keys' : `level ${currentLevel}`} with</p>
                  <p className="mt-4 font-mono text-6xl font-black text-gradient">{score}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.2em] text-slate-500">points</p>

                  <div className="mt-8 w-full max-w-md text-left">
                    <label htmlFor="player-name" className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Leaderboard name</label>
                    <input
                      id="player-name"
                      type="text"
                      name="name"
                      maxLength={12}
                      placeholder="Enter your name"
                      className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3.5 text-white placeholder:text-slate-600 focus:border-cyan-300/50 focus:outline-none focus:ring-4 focus:ring-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-60"
                      required
                      disabled={isSubmitting}
                      autoComplete="nickname"
                    />
                    {submissionError && <p role="alert" className="mt-3 text-sm text-rose-200">{submissionError}</p>}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="mt-3 w-full rounded-2xl bg-cyan-300 px-5 py-3.5 font-extrabold text-slate-950 transition hover:bg-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? 'Saving your score…' : 'Add score to leaderboard'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            <HighScores scores={highScores} currentLevel={currentLevel} gameMode={gameMode} isLoading={scoresLoading} error={scoresError} onRetry={fetchHighScores} />
          </div>

          <GameInstructions level={currentLevel} gameMode={gameMode} />
        </main>

        <footer className="mt-8 flex flex-col gap-2 border-t border-white/[0.07] py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>Typing Balance · Build accuracy one round at a time.</p>
          <p>Three levels · Sixty seconds · Your best score</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
