import React, { useState } from 'react';
import MosquitoGame from '../component/moskitoGame';

export default function Home() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem('gta6_mosquito_best');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Render the full game component directly on Home page when clicked
  if (isPlaying) {
    return (
      <div className="relative h-screen w-screen overflow-hidden">
        {/* Floating Back to Home button */}
        <button
          type="button"
          onClick={() => {
            const saved = localStorage.getItem('gta6_mosquito_best');
            if (saved) setBestScore(parseInt(saved, 10));
            setIsPlaying(false);
          }}
          className="absolute top-3 left-4 z-40 flex items-center gap-1.5 rounded-xl bg-[#27272a] px-3.5 py-2 text-xs font-extrabold tracking-wide text-white shadow-lg transition hover:bg-zinc-700 active:scale-95"
        >
          <span>←</span>
          <span>EXIT</span>
        </button>

        <MosquitoGame
          className="h-screen w-screen"
          onScoreChange={(newScore) => {
            if (newScore > bestScore) setBestScore(newScore);
          }}
        />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#f8f8f9] px-4 font-sans text-zinc-900 select-none">
      {/* Subtle Top Best Score Badge */}
      <div className="absolute top-6 right-6 rounded-2xl bg-[#27272a] px-4 py-2 text-xs font-extrabold tracking-wider text-white uppercase shadow-md">
        BEST SCORE: <span className="text-[#ef4444]">{bestScore}</span>
      </div>

      {/* Center Hero Card */}
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="mb-3 rounded-full bg-zinc-200/80 px-3.5 py-1 text-xs font-extrabold tracking-widest text-zinc-600 uppercase">
          3 AM Final Boss
        </span>

        

        <p className="mt-4 text-sm font-semibold text-zinc-500 sm:text-base">
          Hold &amp; drag to aim your slap. Release to crush the machhar before it ruins your sleep schedule.
        </p>

        {/* Play Game Button */}
        <button
          type="button"
          onClick={() => setIsPlaying(true)}
          className="mt-8 flex items-center gap-3 rounded-2xl bg-[#27272a] px-9 py-4 text-lg font-black tracking-wide text-white shadow-xl transition-all duration-150 hover:-translate-y-0.5 hover:bg-zinc-800 active:translate-y-0 active:scale-95 cursor-pointer"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ef4444] text-xs text-white">
            ▶
          </span>
          <span>PLAY GAME</span>
        </button>

        {/* Quick Controls Hint */}
        <div className="mt-8 flex items-center gap-4 text-xs font-bold text-zinc-400">
          <span>🎯 Hold &amp; Aim</span>
          <span>•</span>
          <span>🖐️ Release to Slap</span>
          <span>•</span>
          <span>🔊 Sound On</span>
        </div>
      </div>
    </div>
  );
}