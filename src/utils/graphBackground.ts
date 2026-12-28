import { GraphBackground } from '../types/workspace';

export interface GraphBgColors {
  bg: string;
  accent: string;
  isDark: boolean;
}

interface StarParticle {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  z: number; // depth layer 0.25..1
  size: number;
  phase: number;
  twinkleSpeed: number;
  driftX: number;
  driftY: number;
}

interface RainColumn {
  xNorm: number;
  y: number;
  speed: number;
  length: number;
  seed: number;
}

const CODE_GLYPHS = '0123456789ABCDEF#[]/+:*';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [34, 197, 94];
}

export interface GraphBackgroundRenderer {
  draw: (
    ctx: CanvasRenderingContext2D,
    preset: GraphBackground,
    width: number,
    height: number,
    colors: GraphBgColors,
    timeSec: number,
    parallaxX: number,
    parallaxY: number
  ) => void;
}

export function createGraphBackgroundRenderer(): GraphBackgroundRenderer {
  const rand = seededRand(20261228);

  const stars: StarParticle[] = Array.from({ length: 120 }, () => ({
    x: rand(),
    y: rand(),
    z: 0.25 + rand() * 0.75,
    size: 0.65 + rand() * 1.45,
    phase: rand() * Math.PI * 2,
    twinkleSpeed: 0.8 + rand() * 1.8,
    driftX: (rand() - 0.5) * 0.0045,
    driftY: -0.0015 - rand() * 0.0035,
  }));

  const rainColumns: RainColumn[] = Array.from({ length: 42 }, (_, idx) => ({
    xNorm: (idx + 0.5) / 42 + (rand() - 0.5) * 0.01,
    y: rand() * 900,
    speed: 22 + rand() * 28,
    length: 6 + Math.floor(rand() * 8),
    seed: Math.floor(rand() * 10000),
  }));

  let lastTime = 0;

  return {
    draw(ctx, preset, width, height, colors, timeSec, parallaxX, parallaxY) {
      const dt = lastTime > 0 ? Math.min(0.05, Math.max(0, timeSec - lastTime)) : 0.016;
      lastTime = timeSec;

      // Always clear with solid theme base
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, width, height);

      if (preset === 'solid' || width <= 0 || height <= 0) {
        return;
      }

      const [ar, ag, ab] = hexToRgb(colors.accent);

      if (preset === 'starfield') {
        // Subtle radial nebula glow centered softly behind the graph
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.08,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.68
        );
        if (colors.isDark) {
          grad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.045)`);
          grad.addColorStop(0.55, 'rgba(59, 130, 246, 0.02)');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        } else {
          grad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.03)`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const px = ((s.x + timeSec * s.driftX + parallaxX * 0.00018 * s.z) % 1 + 1) % 1;
          const py = ((s.y + timeSec * s.driftY + parallaxY * 0.00018 * s.z) % 1 + 1) % 1;
          const twinkle = 0.52 + 0.48 * Math.sin(timeSec * s.twinkleSpeed + s.phase);
          const alpha = colors.isDark
            ? (0.14 + s.z * 0.48) * twinkle
            : (0.08 + s.z * 0.22) * twinkle;

          ctx.beginPath();
          ctx.arc(px * width, py * height, s.size * (0.7 + s.z * 0.45), 0, Math.PI * 2);
          if (i % 9 === 0) {
            ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha * 0.9})`;
          } else {
            ctx.fillStyle = colors.isDark
              ? `rgba(226, 232, 240, ${alpha})`
              : `rgba(71, 85, 105, ${alpha})`;
          }
          ctx.fill();
        }
        return;
      }

      if (preset === 'code-rain') {
        const lineHeight = 17;
        const maxCols = Math.min(rainColumns.length, Math.max(12, Math.floor(width / 32)));
        ctx.save();
        ctx.font = '12px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';

        for (let c = 0; c < maxCols; c++) {
          const col = rainColumns[c];
          col.y += col.speed * dt;
          const totalDrop = height + col.length * lineHeight;
          if (col.y - col.length * lineHeight > height) {
            col.y = -(col.seed % 120) - 20;
          }
          const x = (c + 0.5) * (width / maxCols);
          const stepTick = Math.floor(timeSec * 3.2 + c * 1.7);

          for (let k = 0; k < col.length; k++) {
            const gy = col.y - k * lineHeight;
            if (gy < -lineHeight || gy > height) continue;
            const fade = 1 - k / col.length;
            const glyphIdx = (col.seed + k * 7 + stepTick) % CODE_GLYPHS.length;
            const glyph = CODE_GLYPHS[glyphIdx];

            if (k === 0) {
              ctx.fillStyle = colors.isDark
                ? `rgba(${ar}, ${ag}, ${ab}, 0.16)`
                : `rgba(${ar}, ${ag}, ${ab}, 0.11)`;
            } else {
              const alpha = colors.isDark
                ? fade * 0.085
                : fade * 0.055;
              ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${alpha})`;
            }
            ctx.fillText(glyph, x, gy);
          }
          // Wrap safety for initial huge height resizes
          if (col.y > totalDrop + 120) {
            col.y = 0;
          }
        }
        ctx.restore();
        return;
      }

      if (preset === 'grid') {
        const step = 36;
        const majorEvery = 4;
        const offX = ((-parallaxX * 0.25) % step + step) % step;
        const offY = ((-parallaxY * 0.25) % step + step) % step;

        ctx.save();
        ctx.lineWidth = 1;

        // Minor lines
        ctx.beginPath();
        for (let x = offX; x <= width; x += step) {
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
        }
        for (let y = offY; y <= height; y += step) {
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(width, y + 0.5);
        }
        ctx.strokeStyle = colors.isDark
          ? 'rgba(255, 255, 255, 0.035)'
          : 'rgba(28, 25, 23, 0.045)';
        ctx.stroke();

        // Major lines
        const majorStep = step * majorEvery;
        const mOffX = ((-parallaxX * 0.25) % majorStep + majorStep) % majorStep;
        const mOffY = ((-parallaxY * 0.25) % majorStep + majorStep) % majorStep;

        ctx.beginPath();
        for (let x = mOffX; x <= width; x += majorStep) {
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, height);
        }
        for (let y = mOffY; y <= height; y += majorStep) {
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(width, y + 0.5);
        }
        ctx.strokeStyle = colors.isDark
          ? `rgba(${ar}, ${ag}, ${ab}, 0.075)`
          : `rgba(${ar}, ${ag}, ${ab}, 0.09)`;
        ctx.stroke();

        // Subtle intersection dots on major intersections
        ctx.fillStyle = colors.isDark
          ? `rgba(${ar}, ${ag}, ${ab}, 0.16)`
          : `rgba(${ar}, ${ag}, ${ab}, 0.18)`;
        for (let x = mOffX; x <= width; x += majorStep) {
          for (let y = mOffY; y <= height; y += majorStep) {
            ctx.fillRect(x - 0.5, y - 0.5, 2, 2);
          }
        }
        ctx.restore();
      }
    },
  };
}
