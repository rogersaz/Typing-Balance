import React, { useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { getRandomTrack } from '../utils/music';

interface GameAudioProps {
  isPlaying: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const GameAudio = ({ isPlaying, isMuted, onToggleMute }: GameAudioProps) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (isPlaying) {
      const track = getRandomTrack();
      if (audioRef.current) {
        audioRef.current.src = track;
        audioRef.current.volume = 0.3;
        audioRef.current.load();
        audioRef.current.play().catch(error => {
          console.error('Audio playback failed:', error);
        });
      }
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  return (
    <div>
      <button
        type="button"
        onClick={onToggleMute}
        className="group flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-slate-300 shadow-lg shadow-black/10 transition hover:border-cyan-300/30 hover:bg-cyan-300/10 hover:text-cyan-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        aria-label={isMuted ? "Unmute" : "Mute"}
        title={isMuted ? "Turn sound on" : "Mute sound"}
      >
        {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>
      <audio ref={audioRef} loop />
    </div>
  );
};
