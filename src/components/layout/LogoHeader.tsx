'use client';

import { useEffect, useRef } from 'react';

/**
 * Generative logo header — particles trace "ICC" letterforms
 * through attractor fields, simulating laser engraving.
 * Lightweight canvas version for the dashboard sidebar/header.
 */
export function LogoHeader({ width = 200, height = 60 }: { width?: number; height?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctxOrNull = canvas.getContext('2d');
    if (!ctxOrNull) return;
    const ctx = ctxOrNull;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Build letter attractor field on offscreen canvas
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const octx = offscreen.getContext('2d');
    if (!octx) return;
    octx.fillStyle = '#000';
    octx.fillRect(0, 0, width, height);
    octx.fillStyle = '#fff';
    octx.font = 'bold 42px Helvetica, Arial, sans-serif';
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText('ICC', width / 2, height / 2 - 2);

    // Smaller subtitle
    octx.font = '6px Helvetica, Arial, sans-serif';
    octx.fillStyle = '#888';
    octx.fillText('COMMAND CENTER', width / 2, height / 2 + 22);

    const fieldData = octx.getImageData(0, 0, width, height).data;

    function getFieldBrightness(x: number, y: number): number {
      const px = Math.max(0, Math.min(width - 1, Math.floor(x)));
      const py = Math.max(0, Math.min(height - 1, Math.floor(y)));
      return fieldData[(py * width + px) * 4] / 255;
    }

    // Seeded PRNG
    let seed = 7742;
    function seededRandom(): number {
      seed = (seed * 16807 + 0) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    // Simple noise approximation
    function simpleNoise(x: number, y: number): number {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }

    // Particles
    interface Particle {
      x: number; y: number;
      vx: number; vy: number;
      life: number; age: number;
      maxSpeed: number;
    }

    const particles: Particle[] = [];
    const COUNT = 600;

    function spawnParticle(): Particle {
      const edge = Math.floor(seededRandom() * 4);
      let x: number, y: number;
      if (edge === 0) { x = seededRandom() * width; y = -2; }
      else if (edge === 1) { x = seededRandom() * width; y = height + 2; }
      else if (edge === 2) { x = -2; y = seededRandom() * height; }
      else { x = width + 2; y = seededRandom() * height; }
      return { x, y, vx: 0, vy: 0, life: 150 + seededRandom() * 200, age: 0, maxSpeed: 0.5 + seededRandom() * 1.2 };
    }

    for (let i = 0; i < COUNT; i++) particles.push(spawnParticle());

    // Clear
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, width, height);

    let frame = 0;

    function animate() {
      // Fade trail
      ctx.fillStyle = 'rgba(9, 9, 11, 0.06)';
      ctx.fillRect(0, 0, width, height);

      for (const p of particles) {
        p.age++;
        if (p.age > p.life) {
          const fresh = spawnParticle();
          p.x = fresh.x; p.y = fresh.y; p.vx = 0; p.vy = 0;
          p.age = 0; p.life = fresh.life;
        }

        // Turbulence
        const n = simpleNoise(p.x * 0.03, p.y * 0.03 + frame * 0.002);
        const angle = n * Math.PI * 4;
        const tx = Math.cos(angle) * 0.15;
        const ty = Math.sin(angle) * 0.15;

        const attraction = getFieldBrightness(p.x, p.y);

        if (attraction > 0.3) {
          p.vx += tx * 0.3;
          p.vy += ty * 0.3;
          p.vx *= 0.9;
          p.vy *= 0.9;
        } else {
          // Gradient toward letters
          let gx = 0, gy = 0;
          const sd = 4;
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            const sb = getFieldBrightness(p.x + Math.cos(a) * sd, p.y + Math.sin(a) * sd);
            gx += Math.cos(a) * sb;
            gy += Math.sin(a) * sb;
          }
          const gm = Math.sqrt(gx * gx + gy * gy);
          if (gm > 0.01) { gx /= gm; gy /= gm; }
          p.vx += gx * 0.12 + tx;
          p.vy += gy * 0.12 + ty;
          p.vx *= 0.95;
          p.vy *= 0.95;
        }

        const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (spd > p.maxSpeed) {
          p.vx = (p.vx / spd) * p.maxSpeed;
          p.vy = (p.vy / spd) * p.maxSpeed;
        }

        p.x += p.vx;
        p.y += p.vy;

        // Draw
        const ageFade = Math.sin((p.age / p.life) * Math.PI);
        const alpha = (attraction > 0.3 ? 0.3 : 0.1) * ageFade;

        // Color: white core, red mid, dark edge
        const t = Math.min(1, attraction);
        const r = Math.floor(51 + t * 204); // 51 → 255
        const g = Math.floor(17 + t * 100); // 17 → 117
        const b = Math.floor(17 + t * 50);  // 17 → 67

        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        const sz = attraction > 0.3 ? 1.5 : 0.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
        ctx.fill();
      }

      frame++;
      if (frame < 400) {
        animRef.current = requestAnimationFrame(animate);
      }
    }

    animRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animRef.current);
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height, borderRadius: 6 }}
    />
  );
}
