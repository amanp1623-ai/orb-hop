/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { GameStatus, EntityType, type Entity, type Player } from '../types';

interface GameProps {
  status: GameStatus;
  lives: number;
  onDie: () => void;
  onWin: () => void;
  onHeal: () => void;
  onGameOver: () => void;
  onGameStart: () => void;
}

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const BALL_RADIUS = 15;
const SPEED = 5;
const JUMP_FORCE = -8;
const GRAVITY = 0.4;

export default function Game({ status, lives, onDie, onWin, onHeal, onGameOver, onGameStart }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });

  const playerRef = useRef<Player>({
    x: 50,
    y: 200,
    radius: BALL_RADIUS,
    vx: SPEED,
    vy: 0,
    lives: 3
  });

  const entitiesRef = useRef<Entity[]>([]);
  const scrollXRef = useRef(0);
  const requestRef = useRef<number>(null);
  const statusRef = useRef(status);
  const livesRef = useRef(lives);
  const dimensionsRef = useRef(dimensions);

  // Sync dimensions ref
  useEffect(() => {
    dimensionsRef.current = dimensions;
  }, [dimensions]);

  // Handle Resize
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const { width, height } = entry.contentRect;
        // Keep a minimum size and reasonable aspect ratio
        const finalWidth = Math.max(width, 300);
        const finalHeight = Math.max(height, 200);
        setDimensions({ width: finalWidth, height: finalHeight });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Keep refs in sync with props for the loop
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    livesRef.current = lives;
  }, [lives]);

  const initLevel = useCallback(() => {
    const newEntities: Entity[] = [];
    const levelLength = 5000;
    const h = dimensionsRef.current.height;
    
    for (let x = 400; x < levelLength; x += 300 + Math.random() * 200) {
      const typeRand = Math.random();
      if (typeRand < 0.4) {
        const isTop = Math.random() > 0.5;
        newEntities.push({
          id: `red-${x}`,
          x,
          y: isTop ? 0 : h - 100,
          width: 40,
          height: 100,
          type: EntityType.OBSTACLE_RED
        });
      } else if (typeRand < 0.7) {
        newEntities.push({
          id: `spike-${x}`,
          x,
          y: h - 30,
          width: 60,
          height: 30,
          type: EntityType.SPIKE
        });
      } else {
        newEntities.push({
          id: `green-${x}`,
          x,
          y: 50 + Math.random() * (h - 150),
          width: 40,
          height: 40,
          type: EntityType.OBSTACLE_GREEN
        });
      }
      
      if (Math.random() < 0.2) {
        newEntities.push({
          id: `heart-${x}-h`,
          x: x + 150,
          y: 50 + Math.random() * (h - 100),
          width: 30,
          height: 30,
          type: EntityType.HEART
        });
      }
    }

    newEntities.push({
      id: 'goal',
      x: levelLength + 200,
      y: 0,
      width: 100,
      height: h,
      type: EntityType.GOAL
    });

    entitiesRef.current = newEntities;
    playerRef.current = {
      x: 50,
      y: h / 2,
      radius: BALL_RADIUS,
      vx: SPEED,
      vy: 0,
      lives: 3
    };
    scrollXRef.current = 0;
  }, []);

  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      initLevel();
    }
  }, [status, initLevel]);

  const handleJump = useCallback(() => {
    if (statusRef.current === GameStatus.PLAYING) {
      playerRef.current.vy = JUMP_FORCE;
    } else {
      onGameStart();
    }
  }, [onGameStart]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleJump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleJump]);

  const update = useCallback(() => {
    if (statusRef.current !== GameStatus.PLAYING) return;

    const p = playerRef.current;
    const { width, height } = dimensionsRef.current;

    p.vy += GRAVITY;
    p.y += p.vy;
    p.x += p.vx;

    if (p.y - p.radius < 0) {
      p.y = p.radius;
      p.vy = 0;
    }
    if (p.y + p.radius > height) {
      p.y = height - p.radius;
      p.vy = 0;
    }

    scrollXRef.current = p.x - Math.min(width * 0.2, 100);

    const entities = entitiesRef.current;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      const closestX = Math.max(e.x, Math.min(p.x, e.x + e.width));
      const closestY = Math.max(e.y, Math.min(p.y, e.y + e.height));
      const dx = p.x - closestX;
      const dy = p.y - closestY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < p.radius) {
        if (e.type === EntityType.HEART) {
          onHeal();
          entities.splice(i, 1);
          i--;
          continue;
        } else if (e.type === EntityType.GOAL) {
          onWin();
          return;
        } else {
          onDie();
          p.x = Math.max(50, p.x - 150);
          p.vy = 0;
          break;
        }
      }
    }

    if (livesRef.current <= 0) {
      onGameOver();
    }
  }, [onDie, onWin, onHeal, onGameOver]);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const { width, height } = dimensionsRef.current;
    ctx.clearRect(0, 0, width, height);
    
    // Grid
    ctx.save();
    ctx.strokeStyle = '#F9FAFB';
    ctx.lineWidth = 1;
    const offset = scrollXRef.current % 40;
    for (let x = -offset; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(-scrollXRef.current, 0);

    const entities = entitiesRef.current;
    entities.forEach(e => {
      if (e.x + e.width < scrollXRef.current || e.x > scrollXRef.current + width) return;

      if (e.type === EntityType.OBSTACLE_RED) {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(e.x, e.y, e.width, e.height);
      } else if (e.type === EntityType.OBSTACLE_GREEN) {
        ctx.fillStyle = '#10B981';
        ctx.fillRect(e.x, e.y, e.width, e.height);
      } else if (e.type === EntityType.SPIKE) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + e.height);
        ctx.lineTo(e.x + e.width / 2, e.y);
        ctx.lineTo(e.x + e.width, e.y + e.height);
        ctx.fill();
      } else if (e.type === EntityType.HEART) {
        ctx.fillStyle = '#F472B6';
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('❤️', e.x + e.width / 2, e.y + e.height / 2);
      } else if (e.type === EntityType.GOAL) {
        ctx.fillStyle = '#111827';
        ctx.globalAlpha = 0.05;
        ctx.fillRect(e.x, e.y, e.width, e.height);
        ctx.globalAlpha = 1.0;
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 1;
        ctx.strokeRect(e.x, e.y, e.width, e.height);
      }
    });

    const p = playerRef.current;
    
    // Neon Green Player Glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#39FF14';
    ctx.shadowOffsetY = 0;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#39FF14'; // Neon Green
    ctx.fill();
    
    // Inner sphere detail
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * 0.7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fill();
    
    // Reset shadow for next frame
    ctx.shadowBlur = 0;
    ctx.restore();
  }, []);

  const loop = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (ctx) {
      update();
      draw(ctx);
    }
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [loop]);

  return (
    <div ref={containerRef} className="relative w-full h-full flex items-center justify-center bg-white overflow-hidden rounded-[2rem] border border-gray-200 shadow-[0_20px_50px_rgba(0,0,0,0.05)] min-h-[300px]">
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        onClick={handleJump}
        className="block"
      />
      
      {status === GameStatus.START && (
        <div className="absolute inset-0 bg-white/90 flex flex-col items-center justify-center text-gray-900 backdrop-blur-md p-6">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <h1 className="text-3xl md:text-5xl font-light mb-2 tracking-tighter">
              KINETIC<span className="font-bold">CORE</span>
            </h1>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-12">Initialize Velocity Protocol</p>
            <button 
              onClick={onGameStart}
              className="px-8 md:px-10 py-3 md:py-4 bg-gray-900 hover:bg-black text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full transition-all hover:scale-105 active:scale-95 shadow-xl shadow-gray-200"
            >
              Start Core
            </button>
          </motion.div>
        </div>
      )}

      {status === GameStatus.GAME_OVER && (
        <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center text-gray-950 backdrop-blur-xl p-6 text-center">
          <h1 className="text-3xl md:text-4xl font-light mb-2 tracking-tighter">SEQUENCE <span className="font-bold text-red-500">FAILED</span></h1>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-10">Integrity Compromised</p>
          <button 
            onClick={onGameStart}
            className="px-8 md:px-10 py-3 md:py-4 bg-gray-900 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full transition-all hover:scale-105"
          >
            Re-Initialize
          </button>
        </div>
      )}

      {status === GameStatus.WIN && (
        <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center text-gray-900 backdrop-blur-xl p-6 text-center">
          <h1 className="text-3xl md:text-4xl font-light mb-2 tracking-tighter text-emerald-500">PROTOCOL <span className="font-bold text-gray-900">SECURE</span></h1>
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-10">Data Integrity Maintained</p>
          <button 
            onClick={onGameStart}
            className="px-8 md:px-10 py-3 md:py-4 bg-gray-900 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-full transition-all hover:scale-105"
          >
            New Sequence
          </button>
        </div>
      )}
    </div>
  );
}
