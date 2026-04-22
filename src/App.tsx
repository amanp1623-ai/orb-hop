/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Shield, Zap, Info, Activity } from 'lucide-react';
import Game from './components/Game';
import { GameStatus } from './types';

export default function App() {
  const [status, setStatus] = useState<GameStatus>(GameStatus.START);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  const handleDie = useCallback(() => {
    setLives(prev => {
      const next = prev - 1;
      if (next <= 0) {
        setStatus(GameStatus.GAME_OVER);
        if (score > highScore) setHighScore(score);
      }
      return next;
    });
  }, [score, highScore]);

  const handleHeal = useCallback(() => {
    setLives(prev => Math.min(prev + 1, 5));
    setScore(prev => prev + 100);
  }, []);

  const handleWin = useCallback(() => {
    setStatus(GameStatus.WIN);
    setScore(prev => prev + 1000);
    if (score + 1000 > highScore) setHighScore(score + 1000);
  }, [score, highScore]);

  const handleGameOver = useCallback(() => {
    setStatus(GameStatus.GAME_OVER);
  }, []);

  const handleGameStart = useCallback(() => {
    setStatus(GameStatus.PLAYING);
    setLives(3);
    setScore(0);
  }, []);

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-[#111827] flex flex-col font-sans selection:bg-gray-200">
      {/* Minimalism HUD */}
      <header className="p-4 md:p-8 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-end max-w-7xl mx-auto w-full gap-4 sm:gap-12">
        <div className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-light tracking-tighter text-gray-900">
            KINETIC<span className="font-bold">CORE</span>
          </h1>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gray-400 font-bold">
            Protocol 01 — Obsidian Velocity
          </p>
        </div>

        <div className="flex items-center gap-6 md:gap-12 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex items-center gap-2 md:gap-4">
            <div className="flex gap-1">
              <AnimatePresence mode="popLayout">
                {Array.from({ length: 5 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0 }}
                    animate={{ scale: i < lives ? 1 : 0.8, opacity: i < lives ? 1 : 0.1 }}
                    exit={{ scale: 0, opacity: 0 }}
                  >
                    <Heart 
                      className={`w-3 h-3 md:w-4 md:h-4 ${i < lives ? 'text-pink-500 fill-pink-500' : 'text-gray-300'}`} 
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <span className="text-[9px] md:text-[10px] font-bold text-gray-400 tracking-widest uppercase">
              Lives: 0{lives}
            </span>
          </div>

          <div className="text-right">
            <p className="text-[9px] md:text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-0.5">Distance</p>
            <motion.p 
              key={score}
              className="text-xl md:text-2xl font-mono text-gray-900 leading-none"
            >
              {score.toLocaleString()}m
            </motion.p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-8 pt-4 pb-8 flex flex-col max-w-7xl mx-auto w-full gap-8">
        <div className="flex-grow">
          <Game 
            status={status}
            lives={lives}
            onDie={handleDie}
            onWin={handleWin}
            onHeal={handleHeal}
            onGameOver={handleGameOver}
            onGameStart={handleGameStart}
          />
        </div>

        {/* Info / Footer Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center px-2 gap-4">
          <div className="flex items-center gap-4 opacity-50">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-[9px] uppercase tracking-[0.2em] font-black text-gray-500 text-center">Core Network Stable</span>
          </div>

          <div className="flex items-center gap-8 w-full sm:w-auto justify-center sm:justify-end">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 text-[9px] font-black text-gray-400">
                <span className="bg-white border border-gray-200 px-2 py-0.5 rounded shadow-sm text-gray-900">SPACE</span>
                <span className="tracking-widest uppercase">Jump</span>
              </div>
            </div>
            <span className="text-[10px] uppercase tracking-widest font-black text-gray-300 hidden md:inline">v1.2.0-core</span>
          </div>
        </div>
      </main>

      {/* Minimalism Background Decoration */}
      <div className="fixed inset-0 pointer-events-none -z-10 bg-[#F3F4F6]">
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:24px_24px] opacity-30"></div>
      </div>
    </div>
  );
}
