import { useEffect, useRef } from "react";
import { useChristmasMotion } from "./useChristmasMotion";
import "./christmas.css";

interface StarSpec {
  id: string;
  top: string;
  left: string;
  size: number;
  delay: number;
  duration: number;
  desktopOnly?: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  opacity: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  crystalline: boolean;
  rotation: number;
  spinSpeed: number;
}

// Posicionadas nas áreas abertas da onda superior e margens para não competir com textos e cards.
const GOLDEN_STARS: readonly StarSpec[] = [
  { id: "st-1", top: "14%", left: "6%", size: 12, delay: 0.2, duration: 4.1 },
  { id: "st-2", top: "17%", left: "21%", size: 10, delay: 1.4, duration: 4.8, desktopOnly: true },
  { id: "st-3", top: "13%", left: "38%", size: 11, delay: 0.8, duration: 3.9, desktopOnly: true },
  { id: "st-4", top: "16%", left: "63%", size: 10, delay: 2.1, duration: 4.6, desktopOnly: true },
  { id: "st-5", top: "14%", left: "81%", size: 13, delay: 0.5, duration: 4.3 },
  { id: "st-6", top: "18%", left: "93%", size: 11, delay: 1.9, duration: 3.8 },
  { id: "st-7", top: "34%", left: "3.5%", size: 12, delay: 1.1, duration: 5.1, desktopOnly: true },
  { id: "st-8", top: "46%", left: "95.5%", size: 13, delay: 2.5, duration: 4.4 },
  { id: "st-9", top: "74%", left: "4.5%", size: 11, delay: 0.7, duration: 4.9 },
  { id: "st-10", top: "82%", left: "92%", size: 10, delay: 1.6, duration: 4.2, desktopOnly: true }
];

function createSnowflake(width: number, height: number, randomY: boolean, index: number): Snowflake {
  // Três faixas de profundidade: distante (menor/lento), médio e próximo (maior/mais rápido)
  const depth = Math.random();
  const crystalline = index % 6 === 0;
  const radius = crystalline ? 3.1 + depth * 2.1 : 1.2 + depth * 2.8;
  const speed = 15 + depth * 30;
  const opacity = crystalline ? 0.38 + depth * 0.36 : 0.28 + depth * 0.5;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -radius * 2,
    radius,
    speed,
    opacity,
    driftAmp: 6 + depth * 12,
    driftFreq: 0.35 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
    crystalline,
    rotation: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.22)
  };
}

function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  strokeStyle: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.85, radius * 0.2);
  ctx.lineCap = "round";

  const branchOffset = radius * 0.58;
  const tipLen = radius * 0.3;

  ctx.beginPath();
  for (let arm = 0; arm < 3; arm += 1) {
    const angle = (arm * Math.PI) / 3;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(-cos * radius, -sin * radius);
    ctx.lineTo(cos * radius, sin * radius);

    // Pequenas ramificações nas duas extremidades do eixo
    for (const dir of [-1, 1] as const) {
      const bx = dir * cos * branchOffset;
      const by = dir * sin * branchOffset;
      for (const side of [-0.55, 0.55]) {
        const a = angle + side;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + dir * Math.cos(a) * tipLen, by + dir * Math.sin(a) * tipLen);
      }
    }
  }
  ctx.stroke();
  ctx.restore();
}

function targetFlakeCount(viewportWidth: number): number {
  return viewportWidth <= 768 ? 18 : 42;
}

function isDarkThemeActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.getAttribute("data-theme") === "dark";
}

/**
 * Camada decorativa fixa com neve suave em Canvas 2D e pequenas estrelas douradas.
 * Não intercepta cliques nem foco; respeita prefers-reduced-motion e visibilitychange.
 */
export default function ChristmasOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { isHidden, prefersReducedMotion, isPaused } = useChristmasMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let darkTheme = isDarkThemeActive();
    let rafId = 0;
    let lastTime = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));

      const desired = targetFlakeCount(width);
      if (flakes.length === 0) {
        flakes = Array.from({ length: desired }, (_, idx) =>
          createSnowflake(width, height, true, idx)
        );
      } else if (flakes.length > desired) {
        flakes.length = desired;
      } else {
        while (flakes.length < desired) {
          flakes.push(createSnowflake(width, height, true, flakes.length));
        }
      }
    };

    const drawFrame = (elapsedSec: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        const sway =
          prefersReducedMotion ? 0 : Math.sin(elapsedSec * flake.driftFreq + flake.phase) * flake.driftAmp;
        const drawX = (flake.x + sway + width) % width;

        if (flake.crystalline) {
          const crystalColor = darkTheme
            ? `rgba(255, 250, 244, ${flake.opacity.toFixed(3)})`
            : `rgba(176, 152, 134, ${Math.min(0.72, flake.opacity + 0.08).toFixed(3)})`;
          drawCrystalFlake(ctx, drawX, flake.y, flake.radius, flake.rotation, crystalColor);
          continue;
        }

        // Halo suave garante leitura delicada tanto no fundo creme quanto no cacau escuro
        ctx.beginPath();
        ctx.arc(drawX, flake.y, flake.radius * 1.35, 0, Math.PI * 2);
        ctx.fillStyle = darkTheme
          ? `rgba(255, 250, 244, ${(flake.opacity * 0.22).toFixed(3)})`
          : `rgba(196, 178, 164, ${(flake.opacity * 0.16).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(drawX, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = darkTheme
          ? `rgba(255, 250, 244, ${flake.opacity.toFixed(3)})`
          : `rgba(255, 255, 255, ${Math.min(0.95, flake.opacity + 0.2).toFixed(3)})`;
        ctx.fill();
      }
    };

    resize();
    drawFrame(0);

    const themeObserver = new MutationObserver(() => {
      darkTheme = isDarkThemeActive();
      if (prefersReducedMotion || isHidden) {
        drawFrame(0);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });

    const handleResize = () => {
      resize();
      if (prefersReducedMotion || isHidden) {
        drawFrame(0);
      }
    };
    window.addEventListener("resize", handleResize);

    if (!prefersReducedMotion && !isHidden) {
      const tick = (now: number) => {
        if (lastTime === 0) lastTime = now;
        const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
        lastTime = now;

        for (let i = 0; i < flakes.length; i += 1) {
          const flake = flakes[i];
          flake.y += flake.speed * dt;
          if (flake.crystalline) {
            flake.rotation += flake.spinSpeed * dt;
          }
          if (flake.y - flake.radius * 2 > height) {
            flakes[i] = createSnowflake(width, height, false, i);
          }
        }

        drawFrame(now / 1000);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      themeObserver.disconnect();
    };
  }, [isHidden, prefersReducedMotion]);

  return (
    <div
      className="christmas-overlay"
      data-christmas-paused={isPaused ? "true" : undefined}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="christmas-snow-canvas" />
      <div className="christmas-stars">
        {GOLDEN_STARS.map(star => (
          <span
            key={star.id}
            className={`christmas-star ${star.desktopOnly ? "christmas-star--desktop-only" : ""}`}
            style={
              {
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                "--star-delay": `${star.delay}s`,
                "--star-duration": `${star.duration}s`
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
              <path d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}
