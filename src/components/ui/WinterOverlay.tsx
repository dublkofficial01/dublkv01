'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Active every year from Nov 30 (handles "31 Nov") through Jan 5.
 */
export function isWinterSeason(date: Date = new Date()): boolean {
  const month = date.getMonth(); // 0 = Jan, 10 = Nov, 11 = Dec
  const day = date.getDate();
  return (month === 10 && day >= 30) || month === 11 || (month === 0 && day <= 5);
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  wobblePhase: number;
  wobbleSpeed: number;
  isCrystal: boolean;
}

export default function WinterOverlay() {
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const winter = isWinterSeason();
    setActive(winter);

    if (winter) {
      document.documentElement.classList.add('winter-season');
    } else {
      document.documentElement.classList.remove('winter-season');
    }

    return () => {
      document.documentElement.classList.remove('winter-season');
    };
  }, []);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakeCount = Math.min(85, Math.max(35, Math.floor(width / 20)));
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.2 + 0.9,
      speedY: Math.random() * 0.85 + 0.35,
      speedX: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.55 + 0.25,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: Math.random() * 0.02 + 0.008,
      isCrystal: Math.random() < 0.18,
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const drawCrystal = (x: number, y: number, r: number, opacity: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = `rgba(224, 242, 254, ${opacity})`;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-r * 1.9, 0);
        ctx.lineTo(r * 1.9, 0);
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = () => {
      if (document.hidden) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.wobblePhase += f.wobbleSpeed;
        f.y += f.speedY;
        f.x += f.speedX + Math.sin(f.wobblePhase) * 0.35;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        if (f.isCrystal) {
          drawCrystal(f.x, f.y, f.radius, f.opacity);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(240, 249, 255, ${f.opacity})`;
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      {/* Falling snow & crystal snowflakes */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
      />

      {/* Subtle icy corner frost vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
        style={{
          background:
            'radial-gradient(circle at 0% 0%, rgba(186, 230, 253, 0.06) 0%, transparent 24%), radial-gradient(circle at 100% 0%, rgba(186, 230, 253, 0.06) 0%, transparent 24%)',
        }}
      />
    </>
  );
}
