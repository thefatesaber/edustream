'use client';

import React, { useEffect, useMemo } from 'react';

interface SeasonAnimationProps {
  onComplete: () => void;
}

// --- 1. DEFAULT CONFETTI ---
export function DefaultConfetti({ onComplete }: SeasonAnimationProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  const particles = useMemo(() => {
    const colors = ['#003f98', '#f59e2e', '#558b2f', '#ec407a'];
    return Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      color: colors[i % colors.length],
      angle: Math.random() * 360,
      velocity: 100 + Math.random() * 150,
      size: 6 + Math.random() * 4,
      rotation: Math.random() * 360,
      delay: Math.random() * 0.2,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[200] overflow-hidden">
      <style>{`
        @keyframes confettiBurst {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
          30% { opacity: 1; }
          100% { transform: translate(var(--tw-tx), var(--tw-ty)) rotate(var(--tw-tr)) scale(1); opacity: 0; }
        }
      `}</style>
      {particles.map((p) => {
        const rad = (p.angle * Math.PI) / 180;
        const tx = Math.cos(rad) * p.velocity;
        const ty = Math.sin(rad) * p.velocity + 300;
        return (
          <div
            key={p.id}
            className="absolute top-1/2 left-1/2"
            style={{
              width: `${p.size}px`,
              height: `${p.size * 0.8}px`,
              backgroundColor: p.color,
              borderRadius: p.id % 3 === 0 ? '50%' : '2px',
              animation: `confettiBurst 2.5s cubic-bezier(0.1, 0.8, 0.3, 1) ${p.delay}s forwards`,
              '--tw-tx': `${tx}px`,
              '--tw-ty': `${ty}px`,
              '--tw-tr': `${p.rotation + 720}deg`,
            } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
}

// --- 2. SUMMER RAYS ---
export function SummerRays({ onComplete }: SeasonAnimationProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  const rays = useMemo(() => Array.from({ length: 8 }), []);
  const sparks = useMemo(() => Array.from({ length: 12 }).map((_, i) => ({
    id: i,
    left: 20 + Math.random() * 60,
    delay: Math.random() * 1,
    size: 4 + Math.random() * 6,
  })), []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[200] flex items-center justify-center overflow-hidden">
      <style>{`
        @keyframes rayExpand {
          0% { transform: rotate(var(--tw-rot)) scaleX(0); opacity: 0; }
          20% { opacity: 0.4; }
          100% { transform: rotate(var(--tw-rot)) scaleX(1.5); opacity: 0; }
        }
        @keyframes sparkFloat {
          0% { transform: translateY(100vh) scale(0); opacity: 0; }
          50% { opacity: 1; transform: translateY(50vh) scale(1.2); }
          100% { transform: translateY(-10vh) scale(0.5); opacity: 0; }
        }
      `}</style>
      {rays.map((_, i) => (
        <div
          key={i}
          className="absolute w-[100vw] h-24 bg-linear-to-r from-[#f59e2e] to-transparent origin-left"
          style={{
            '--tw-rot': `${i * 45}deg`,
            animation: `rayExpand 2.5s ease-out forwards`,
          } as React.CSSProperties}
        />
      ))}
      {sparks.map((s) => (
        <div
          key={s.id}
          className="absolute bottom-0 w-2 h-2 rounded-full bg-[#ffd54f] shadow-[0_0_10px_#ffd54f]"
          style={{
            left: `${s.left}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            animation: `sparkFloat 2.8s ease-in ${s.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

// --- 3. SPRING PETALS ---
export function SpringPetals({ onComplete }: SeasonAnimationProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  const petals = useMemo(() => Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    left: Math.random() * 100,
    size: 15 + Math.random() * 10,
    delay: Math.random() * 1.5,
    duration: 2 + Math.random() * 0.8,
    drift: (Math.random() - 0.5) * 100,
  })), []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[200] overflow-hidden">
      <style>{`
        @keyframes petalFall {
          0% { transform: translateY(-10vh) translateX(0) rotate(0deg); opacity: 0; }
          10% { opacity: 1; }
          100% { transform: translateY(110vh) translateX(var(--tw-drift)) rotate(360deg); opacity: 0; }
        }
      `}</style>
      {petals.map((p) => (
        <div
          key={p.id}
          className="absolute text-pink-300"
          style={{
            left: `${p.left}%`,
            fontSize: `${p.size}px`,
            animation: `petalFall ${p.duration}s linear ${p.delay}s forwards`,
            '--tw-drift': `${p.drift}px`,
          } as React.CSSProperties}
        >
          🌸
        </div>
      ))}
    </div>
  );
}

// --- 4. AUTUMN LEAVES ---
export function AutumnLeaves({ onComplete }: SeasonAnimationProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  const leaves = useMemo(() => {
    const emojis = ['🍂', '🍁'];
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      emoji: emojis[i % 2],
      left: Math.random() * 100,
      delay: Math.random() * 1,
      duration: 2.2 + Math.random() * 0.5,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[200] overflow-hidden">
      <style>{`
        @keyframes leafFall {
          0% { transform: translateY(-10vh) translateX(0) rotateX(0) rotateZ(0); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translateY(110vh) translateX(50px) rotateX(720deg) rotateZ(360deg); opacity: 0; }
        }
      `}</style>
      {leaves.map((l) => (
        <div
          key={l.id}
          className="absolute"
          style={{
            left: `${l.left}%`,
            fontSize: '24px',
            animation: `leafFall ${l.duration}s ease-in-out ${l.delay}s forwards`,
          }}
        >
          {l.emoji}
        </div>
      ))}
    </div>
  );
}

// --- 5. WINTER SNOWFLAKES ---
export function WinterSnowflakes({ onComplete }: SeasonAnimationProps) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2800);
    return () => clearTimeout(timer);
  }, [onComplete]);

  const flakes = useMemo(() => Array.from({ length: 20 }).map((_, i) => {
    const sizeCategory = i % 3;
    return {
      id: i,
      left: Math.random() * 100,
      size: sizeCategory === 0 ? 8 : sizeCategory === 1 ? 14 : 22,
      speed: sizeCategory === 0 ? 2.8 : sizeCategory === 1 ? 2.4 : 2.0,
      delay: Math.random() * 1,
      drift: (Math.random() - 0.5) * 40,
    };
  }), []);

  return (
    <div className="fixed inset-0 pointer-events-none z-[200] overflow-hidden">
      <style>{`
        @keyframes snowFall {
          0% { transform: translateY(-10vh) translateX(0); opacity: 0; }
          20% { opacity: 0.8; }
          100% { transform: translateY(110vh) translateX(var(--tw-drift)); opacity: 0; }
        }
      `}</style>
      {flakes.map((f) => (
        <div
          key={f.id}
          className="absolute text-white drop-shadow-sm"
          style={{
            left: `${f.left}%`,
            fontSize: `${f.size}px`,
            animation: `snowFall ${f.speed}s linear ${f.delay}s forwards`,
            '--tw-drift': `${f.drift}px`,
          } as React.CSSProperties}
        >
          ❄️
        </div>
      ))}
    </div>
  );
}

// --- WRAPPER ---
export default function SeasonAnimation({ theme, onComplete }: { theme: string; onComplete: () => void }) {
  switch (theme) {
    case 'summer': return <SummerRays onComplete={onComplete} />;
    case 'spring': return <SpringPetals onComplete={onComplete} />;
    case 'autumn': return <AutumnLeaves onComplete={onComplete} />;
    case 'winter': return <WinterSnowflakes onComplete={onComplete} />;
    default: return <DefaultConfetti onComplete={onComplete} />;
  }
}
