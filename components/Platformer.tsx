'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Trophy, Heart, Play, RotateCcw } from 'lucide-react';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Player extends Rect {
  vx: number;
  vy: number;
  isGrounded: boolean;
}

interface Enemy extends Rect {
  vx: number;
  vy: number;
  dead: boolean;
}

interface Coin extends Rect {
  collected: boolean;
}

const AABB = (r1: Rect, r2: Rect) => {
  return (
    r1.x < r2.x + r2.w &&
    r1.x + r1.w > r2.x &&
    r1.y < r2.y + r2.h &&
    r1.y + r1.h > r2.y
  );
};

export default function Platformer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const state = useRef({
    score: 0,
    lives: 3,
    isGameOver: false,
    isGameWon: false,
    keys: { left: false, right: false, up: false },
    player: { x: 50, y: 400, w: 32, h: 32, vx: 0, vy: 0, isGrounded: false } as Player,
    cameraX: 0,
    platforms: [] as Rect[],
    coins: [] as Coin[],
    enemies: [] as Enemy[],
    flagPole: { x: 2800, y: 150, w: 10, h: 400 } as Rect,
  });

  const loadLevel = useCallback(() => {
    state.current.player = { x: 50, y: 400, w: 32, h: 32, vx: 0, vy: 0, isGrounded: false };
    state.current.platforms = [
      { x: -100, y: 550, w: 3400, h: 100 }, // Floor
      { x: 300, y: 400, w: 120, h: 32 },
      { x: 500, y: 300, w: 120, h: 32 },
      { x: 800, y: 450, w: 120, h: 32 },
      { x: 920, y: 450, w: 120, h: 32 },
      { x: 1200, y: 350, w: 200, h: 32 },
      { x: 1500, y: 250, w: 120, h: 32 },
      { x: 1800, y: 350, w: 120, h: 32 },
      { x: 2100, y: 450, w: 120, h: 32 },
      { x: 2400, y: 350, w: 200, h: 32 },
      { x: -100, y: 0, w: 100, h: 600 }, // Left Wall
    ];
    state.current.coins = [
      { x: 350, y: 360, w: 20, h: 20, collected: false },
      { x: 550, y: 260, w: 20, h: 20, collected: false },
      { x: 850, y: 410, w: 20, h: 20, collected: false },
      { x: 970, y: 410, w: 20, h: 20, collected: false },
      { x: 1250, y: 310, w: 20, h: 20, collected: false },
      { x: 1300, y: 310, w: 20, h: 20, collected: false },
      { x: 1550, y: 210, w: 20, h: 20, collected: false },
      { x: 1850, y: 310, w: 20, h: 20, collected: false },
      { x: 2150, y: 410, w: 20, h: 20, collected: false },
      { x: 2450, y: 310, w: 20, h: 20, collected: false },
      { x: 2500, y: 310, w: 20, h: 20, collected: false },
    ];
    state.current.enemies = [
      { x: 600, y: 518, w: 32, h: 32, vx: -1.5, vy: 0, dead: false },
      { x: 1000, y: 518, w: 32, h: 32, vx: -1.5, vy: 0, dead: false },
      { x: 1300, y: 318, w: 32, h: 32, vx: -1, vy: 0, dead: false },
      { x: 1700, y: 518, w: 32, h: 32, vx: -1.5, vy: 0, dead: false },
      { x: 2200, y: 518, w: 32, h: 32, vx: -1.5, vy: 0, dead: false },
    ];
    state.current.cameraX = 0;
  }, []);

  const startGame = () => {
    state.current.score = 0;
    state.current.lives = 3;
    state.current.isGameOver = false;
    state.current.isGameWon = false;
    setScore(0);
    setLives(3);
    setGameOver(false);
    setGameWon(false);
    loadLevel();
    setGameStarted(true);
  };

  useEffect(() => {
    if (!gameStarted) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const keys = state.current.keys;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.up = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keys = state.current.keys;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.up = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const playerDie = () => {
      state.current.lives -= 1;
      setLives(state.current.lives);
      if (state.current.lives <= 0) {
        state.current.isGameOver = true;
        setGameOver(true);
      } else {
        loadLevel();
      }
    };

    const update = () => {
      if (state.current.isGameOver || state.current.isGameWon) return;

      const { player, keys, platforms, coins, enemies, flagPole } = state.current;

      // Player X Physics
      if (keys.left) player.vx -= 1.5;
      if (keys.right) player.vx += 1.5;
      player.vx *= 0.8; // friction

      if (player.vx > 6) player.vx = 6;
      if (player.vx < -6) player.vx = -6;

      player.x += player.vx;

      // Platform X collisions
      for (const p of platforms) {
        if (AABB(player, p)) {
          if (player.vx > 0) {
            player.x = p.x - player.w;
            player.vx = 0;
          } else if (player.vx < 0) {
            player.x = p.x + p.w;
            player.vx = 0;
          }
        }
      }

      // Player Y Physics
      player.vy += 0.6; // gravity
      if (player.vy > 12) player.vy = 12; // Terminal velocity
      player.y += player.vy;
      player.isGrounded = false;

      // Platform Y collisions
      for (const p of platforms) {
        if (AABB(player, p)) {
          if (player.vy > 0) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.isGrounded = true;
          } else if (player.vy < 0) {
            player.y = p.y + p.h;
            player.vy = 0;
          }
        }
      }

      // Jump
      if (keys.up && player.isGrounded) {
        player.vy = -14;
        player.isGrounded = false;
        keys.up = false; // Prevent holding jump
      }

      // Level boundaries
      if (player.x < 0) {
        player.x = 0;
        player.vx = 0;
      }
      if (player.y > CANVAS_HEIGHT + 100) {
        playerDie();
        return;
      }

      // Coins
      for (const c of coins) {
        if (!c.collected && AABB(player, c)) {
          c.collected = true;
          state.current.score += 10;
          setScore(state.current.score);
        }
      }

      // Enemies
      for (const e of enemies) {
        if (e.dead) continue;

        e.vy += 0.6;
        e.x += e.vx;

        let hitWall = false;
        for (const p of platforms) {
          if (AABB(e, p)) {
            hitWall = true;
            if (e.vx > 0) e.x = p.x - e.w;
            else if (e.vx < 0) e.x = p.x + p.w;
          }
        }

        // Edge detection to prevent walking off platforms
        const edgeCheckRect = {
          x: e.vx > 0 ? e.x + e.w : e.x - 5,
          y: e.y + e.h + 1,
          w: 5,
          h: 5,
        };
        let groundAheadAABB = false;
        for (const p of platforms) {
          if (AABB(edgeCheckRect, p)) {
            groundAheadAABB = true;
            break;
          }
        }

        if (hitWall || (!groundAheadAABB && e.vy === 0)) {
          e.vx *= -1;
        }

        e.y += e.vy;
        for (const p of platforms) {
          if (AABB(e, p)) {
            if (e.vy > 0) {
              e.y = p.y - e.h;
              e.vy = 0;
            } else if (e.vy < 0) {
              e.y = p.y + p.h;
              e.vy = 0;
            }
          }
        }

        // Collision with player
        if (AABB(player, e)) {
          // Check if player is falling onto enemy
          if (player.vy > 0 && player.y + player.h < e.y + e.h / 2 + 15) {
            e.dead = true;
            player.vy = -10; // bounce
            state.current.score += 50;
            setScore(state.current.score);
          } else {
            playerDie();
            return;
          }
        }
      }

      // Flagpole (Win)
      if (AABB(player, flagPole)) {
        state.current.isGameWon = true;
        setGameWon(true);
      }

      // Update Camera
      let targetCameraX = player.x - CANVAS_WIDTH / 2 + player.w / 2;
      if (targetCameraX < 0) targetCameraX = 0;
      if (targetCameraX > 3200 - CANVAS_WIDTH) targetCameraX = 3200 - CANVAS_WIDTH;
      state.current.cameraX += (targetCameraX - state.current.cameraX) * 0.1;
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
      const { player, platforms, coins, enemies, cameraX, flagPole } = state.current;

      // Sky
      ctx.fillStyle = '#5C94FC';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Clouds (Parallax)
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 15; i++) {
        const baseX = (i * 250 - cameraX * 0.2) % (CANVAS_WIDTH + 300);
        const actualX = baseX < -100 ? baseX + CANVAS_WIDTH + 300 : baseX;
        const y = 80 + (i % 3) * 40;

        ctx.beginPath();
        // Drawing pill shaped clouds
        ctx.roundRect(actualX, y, 120, 40, 20);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(-cameraX, 0);

      // Draw Flagpole
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(flagPole.x, flagPole.y, flagPole.w, flagPole.h);
      ctx.fillStyle = '#22c55e'; // Green flag
      ctx.fillRect(flagPole.x + flagPole.w, flagPole.y + 20, 60, 40);

      // Draw Platforms
      for (const p of platforms) {
        if (p.w === 100 && p.h === 600) continue; // Skip drawing left invisible wall
        
        ctx.fillStyle = '#C84C0C'; // Dirt
        ctx.fillRect(p.x, p.y, p.w, p.h);
        
        // Grass top
        ctx.fillStyle = '#F83800'; 
        ctx.fillRect(p.x, p.y, p.w, Math.min(12, p.h));

        // Black border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }

      // Draw Coins
      for (const c of coins) {
        if (!c.collected) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(c.x + c.w / 2, c.y + c.h / 2, c.w / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(c.x + c.w / 2, c.y + c.h / 2, c.w / 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw Enemies
      for (const e of enemies) {
        if (!e.dead) {
          ctx.fillStyle = '#881337'; // Dark Red goomba
          ctx.fillRect(e.x, e.y, e.w, e.h);
          // Eyes
          ctx.fillStyle = '#fff';
          ctx.fillRect(e.x + 4, e.y + 8, 8, 8);
          ctx.fillRect(e.x + e.w - 12, e.y + 8, 8, 8);
          ctx.fillStyle = '#000';
          const eyeOffsetX = e.vx > 0 ? 2 : 0;
          ctx.fillRect(e.x + 6 + eyeOffsetX, e.y + 10, 4, 4);
          ctx.fillRect(e.x + e.w - 10 + eyeOffsetX, e.y + 10, 4, 4);
        }
      }

      // Draw Player
      ctx.fillStyle = '#ef4444'; // Mario Red
      ctx.fillRect(player.x, player.y, player.w, player.h);

      // Hat
      ctx.fillRect(player.x - (state.current.keys.left ? 4 : 0), player.y - 4, player.w + 4, 8);

      // Overalls
      ctx.fillStyle = '#3b82f6'; // Blue
      ctx.fillRect(player.x, player.y + player.h / 2, player.w, player.h / 2);

      // Face area
      ctx.fillStyle = '#fca5a5'; // Skin
      ctx.fillRect(player.x + (state.current.keys.left ? 0 : 12), player.y + 4, 20, 16);

      // Eye
      ctx.fillStyle = '#000';
      ctx.fillRect(player.x + (state.current.keys.left ? 4 : 24), player.y + 8, 4, 4);

      ctx.restore();
    };

    const loop = () => {
      update();
      draw(ctx);
      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, [gameStarted, loadLevel]);

  const handleButtonDown = (dir: 'left' | 'right' | 'up') => {
    state.current.keys[dir] = true;
  };
  const handleButtonUp = (dir: 'left' | 'right' | 'up') => {
    state.current.keys[dir] = false;
  };

  return (
    <div className="w-full flex flex-col items-center select-none touch-none">
      <div className="relative w-full max-w-4xl aspect-[4/3] bg-[#5C94FC] text-white font-mono rounded-lg overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-[12px] border-black">
        {/* UI Overlay HUD */}
        <header className="absolute top-0 left-0 w-full flex justify-between items-start p-6 text-xl md:text-3xl drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] z-20 pointer-events-none">
          <div className="flex flex-col">
            <span>MARIO</span>
            <span className="font-bold">{score.toString().padStart(6, '0')}</span>
          </div>
          <div className="flex flex-col items-center hidden sm:flex">
            <span className="flex items-center gap-2">
              <div className="w-4 h-6 bg-yellow-400 border-2 border-black"></div> × {lives}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span>WORLD</span>
            <span className="font-bold">1-1</span>
          </div>
          <div className="flex flex-col items-end">
            <span>TIME</span>
            <span className="font-bold">342</span>
          </div>
        </header>

        {!gameStarted ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-30 text-white backdrop-blur-sm">
            <h1 className="text-5xl md:text-7xl font-black text-white drop-shadow-[0_4px_0_#F83800] mb-8 tracking-tighter text-center" style={{ WebkitTextStroke: '2px black' }}>
              SUPER CLONE BROS
            </h1>
            <button
              onClick={startGame}
              className="flex items-center gap-3 px-8 py-4 bg-[#F83800] hover:bg-[#C84C0C] text-white font-bold rounded-xl border-4 border-black text-2xl transition-transform hover:scale-105 active:scale-95 shadow-[0_4px_0_#000]"
            >
              <Play fill="currentColor" /> START GAME
            </button>
            <p className="mt-8 text-white/80 font-mono text-center px-4 bg-black/50 p-4 rounded-xl border-2 border-white/20">
              Controls: Arrow Keys / WASD to move.<br />Up Arrow / Space to jump.
            </p>
          </div>
        ) : null}

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-30 text-white">
            <h2 className="text-5xl md:text-6xl font-black text-red-500 mb-4 tracking-widest text-center drop-shadow-[0_4px_0_#000]">GAME OVER</h2>
            <p className="text-2xl mb-8 font-mono">Final Score: {score}</p>
            <button
              onClick={startGame}
              className="flex items-center gap-2 px-6 py-3 bg-white text-black font-bold rounded-xl border-4 border-black text-xl hover:bg-gray-200 transition-transform active:scale-95 shadow-[0_4px_0_#000]"
            >
              <RotateCcw /> Try Again
            </button>
          </div>
        )}

        {gameWon && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-30 text-white">
            <h2 className="text-5xl md:text-6xl font-black text-green-400 mb-4 tracking-widest text-center drop-shadow-[0_4px_0_#000]">LEVEL CLEARED!</h2>
            <p className="text-2xl mb-8 font-mono">Final Score: {score}</p>
            <button
              onClick={startGame}
              className="flex items-center gap-2 px-6 py-3 bg-white text-black font-bold rounded-xl border-4 border-black text-xl hover:bg-gray-200 transition-transform active:scale-95 shadow-[0_4px_0_#000]"
            >
              <RotateCcw /> Play Again
            </button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full h-full block"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Touch Overlay Controls */}
        <div className="absolute bottom-6 left-6 md:bottom-12 md:left-12 flex gap-4 z-50 md:hidden">
          <button
            onPointerDown={() => handleButtonDown('left')}
            onPointerUp={() => handleButtonUp('left')}
            onPointerLeave={() => handleButtonUp('left')}
            className="w-14 h-14 md:w-16 md:h-16 bg-white/20 backdrop-blur-sm rounded-xl border-2 border-white/40 flex items-center justify-center text-3xl md:text-4xl shadow-xl active:bg-white/40"
          >
            ←
          </button>
          <button
            onPointerDown={() => handleButtonDown('right')}
            onPointerUp={() => handleButtonUp('right')}
            onPointerLeave={() => handleButtonUp('right')}
            className="w-14 h-14 md:w-16 md:h-16 bg-white/20 backdrop-blur-sm rounded-xl border-2 border-white/40 flex items-center justify-center text-3xl md:text-4xl shadow-xl active:bg-white/40"
          >
            →
          </button>
        </div>
        <div className="absolute bottom-6 right-6 md:bottom-12 md:right-12 flex gap-4 md:gap-6 z-50 md:hidden">
          <div className="flex flex-col items-center">
             <button
               className="w-16 h-16 md:w-20 md:h-20 bg-red-500/40 backdrop-blur-sm rounded-full border-4 border-red-200/50 flex items-center justify-center text-2xl md:text-3xl font-bold shadow-xl active:bg-red-500/60"
             >
               B
             </button>
             <span className="text-[10px] md:text-xs mt-1 text-white/80 font-bold drop-shadow-md">RUN</span>
          </div>
          <div className="flex flex-col items-center">
             <button
               onPointerDown={() => handleButtonDown('up')}
               onPointerUp={() => handleButtonUp('up')}
               onPointerLeave={() => handleButtonUp('up')}
               className="w-16 h-16 md:w-20 md:h-20 bg-white/30 backdrop-blur-sm rounded-full border-4 border-white/50 flex items-center justify-center text-2xl md:text-3xl font-bold shadow-xl active:bg-white/50"
             >
               A
             </button>
             <span className="text-[10px] md:text-xs mt-1 text-white/80 font-bold drop-shadow-md">JUMP</span>
          </div>
        </div>

        {/* Vignette */}
        <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.3)] z-40"></div>
      </div>
    </div>
  );
}
