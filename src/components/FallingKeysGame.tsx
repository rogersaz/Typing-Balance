import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart } from 'lucide-react';
import { GAME_LEVELS } from '../utils/gameConfig';

interface FallingKey {
  id: number;
  key: string;
  x: number;
  y: number;
}

interface FallingKeysGameProps {
  level: number;
  sessionId: number;
  onScore: (points: number) => void;
  onGameOver: () => void;
}

const SPEED_BY_LEVEL: Record<number, number> = { 1: 0.72, 2: 0.9, 3: 1.02 };
const SPAWN_BY_LEVEL: Record<number, number> = { 1: 900, 2: 780, 3: 680 };

export const FallingKeysGame = ({ level, sessionId, onScore, onGameOver }: FallingKeysGameProps) => {
  const [keys, setKeys] = useState<FallingKey[]>([]);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(0);
  const keysRef = useRef<FallingKey[]>([]);
  const livesRef = useRef(3);
  const comboRef = useRef(0);
  const nextIdRef = useRef(0);
  const gameOverRef = useRef(false);
  const levelConfig = GAME_LEVELS[level];

  const syncKeys = useCallback((nextKeys: FallingKey[]) => {
    keysRef.current = nextKeys;
    setKeys(nextKeys);
  }, []);

  const loseLife = useCallback(() => {
    if (gameOverRef.current) return;

    comboRef.current = 0;
    setCombo(0);
    const nextLives = Math.max(0, livesRef.current - 1);
    livesRef.current = nextLives;
    setLives(nextLives);
    onScore(levelConfig.incorrectPoints);

    if (nextLives === 0) {
      gameOverRef.current = true;
      onGameOver();
    }
  }, [levelConfig.incorrectPoints, onGameOver, onScore]);

  useEffect(() => {
    keysRef.current = [];
    livesRef.current = 3;
    comboRef.current = 0;
    nextIdRef.current = 0;
    gameOverRef.current = false;
    setKeys([]);
    setLives(3);
    setCombo(0);
  }, [sessionId]);

  useEffect(() => {
    const spawnKey = () => {
      if (gameOverRef.current) return;
      const nextKey: FallingKey = {
        id: nextIdRef.current++,
        key: levelConfig.keys[Math.floor(Math.random() * levelConfig.keys.length)],
        x: 8 + Math.random() * 80,
        y: -12,
      };
      syncKeys([...keysRef.current, nextKey]);
    };

    spawnKey();
    const spawnTimer = window.setInterval(spawnKey, SPAWN_BY_LEVEL[level]);
    return () => window.clearInterval(spawnTimer);
  }, [level, levelConfig.keys, sessionId, syncKeys]);

  useEffect(() => {
    const movementTimer = window.setInterval(() => {
      if (gameOverRef.current) return;

      const moved = keysRef.current.map((item) => ({
        ...item,
        y: item.y + SPEED_BY_LEVEL[level],
      }));
      const missedCount = moved.filter((item) => item.y >= 88).length;
      syncKeys(moved.filter((item) => item.y < 88));

      for (let index = 0; index < missedCount && !gameOverRef.current; index += 1) {
        loseLife();
      }
    }, 50);

    return () => window.clearInterval(movementTimer);
  }, [level, loseLife, sessionId, syncKeys]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (gameOverRef.current || event.key === 'Shift') return;

      const matchingKey = keysRef.current
        .filter((item) => item.key === event.key)
        .sort((a, b) => b.y - a.y)[0];

      if (matchingKey) {
        event.preventDefault();
        syncKeys(keysRef.current.filter((item) => item.id !== matchingKey.id));
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;
        setCombo(nextCombo);
        const comboBonus = Math.min(3, Math.floor(nextCombo / 5));
        onScore(levelConfig.correctPoints + comboBonus);
      } else if (levelConfig.keys.includes(event.key)) {
        comboRef.current = 0;
        setCombo(0);
        onScore(levelConfig.incorrectPoints);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [levelConfig.correctPoints, levelConfig.incorrectPoints, levelConfig.keys, onScore, sessionId, syncKeys]);

  return (
    <div className="falling-arena relative h-[285px] overflow-hidden rounded-3xl border border-white/10 bg-slate-950/55 sm:h-[315px]" aria-label="Falling Keys game area">
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-slate-950 via-slate-950/90 to-transparent px-4 pb-8 pt-3 sm:px-5">
        <div className="flex items-center gap-2" aria-live="polite" aria-label={`${lives} lives remaining`}>
          {[0, 1, 2].map((heart) => (
            <Heart key={heart} className={`h-5 w-5 ${heart < lives ? 'fill-rose-400 text-rose-400' : 'text-slate-700'}`} aria-hidden="true" />
          ))}
        </div>
        <div className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold ${combo >= 5 ? 'border-amber-300/30 bg-amber-300/10 text-amber-200' : 'border-white/10 bg-white/5 text-slate-400'}`} aria-live="polite">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          {combo} combo
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-[10%] border-t border-dashed border-cyan-300/35" aria-hidden="true" />
      <span className="absolute bottom-2 left-3 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300/50" aria-hidden="true">Danger line</span>

      {keys.map((item) => (
        <span
          key={item.id}
          className="falling-key absolute flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-300/35 bg-gradient-to-br from-cyan-300/25 to-violet-400/20 font-mono text-xl font-black uppercase text-white shadow-[0_8px_22px_rgba(34,211,238,0.2)] sm:h-12 sm:w-12 sm:text-2xl"
          style={{ left: `${item.x}%`, top: `${item.y}%` }}
          aria-hidden="true"
        >
          {item.key}
        </span>
      ))}
    </div>
  );
};
