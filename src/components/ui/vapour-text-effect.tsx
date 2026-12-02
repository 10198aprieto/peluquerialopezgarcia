"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * VapourText
 *
 * Renders a piece of text as canvas particles that periodically vaporize and
 * reform. The text itself stays in the DOM (so crawlers and screen readers
 * still read it) and the canvas only overlays it, inheriting font, size and
 * colour from the surrounding markup.
 */

type Particle = {
  x: number;
  y: number;
  originalX: number;
  originalY: number;
  r: number;
  g: number;
  b: number;
  originalAlpha: number;
  opacity: number;
  velocityX: number;
  velocityY: number;
  speed: number;
  size: number;
  shouldFadeQuickly: boolean;
};

type Phase = "vaporizing" | "fadingIn" | "waiting";

const probe = (() => {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  return canvas.getContext("2d");
})();

/** Resolves any CSS colour (hex, rgb, oklch…) to a [r, g, b] triple. */
function toRgb(color: string): [number, number, number] {
  if (!probe) return [244, 239, 242];
  probe.fillStyle = "#f4eff2";
  probe.fillStyle = color;
  const resolved = probe.fillStyle.trim();
  const hex = resolved.match(/^#([\da-f]{6})$/i)?.[1];
  if (hex) {
    const value = parseInt(hex, 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }
  const rgb = resolved.match(/rgba?\(([^)]+)\)/)?.[1];
  if (rgb) {
    const parts = rgb.split(/[\s,]+/).map(Number);
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  }
  return [244, 239, 242];
}

/** Vaporize spread grows with the font size; interpolated from known points. */
function spreadForFontSize(size: number) {
  const points = [
    { size: 20, spread: 0.2 },
    { size: 50, spread: 0.5 },
    { size: 100, spread: 1.5 },
  ];
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return 0.5;
  if (size <= first.size) return first.spread;
  if (size >= last.size) return last.spread;
  let i = 0;
  while (i < points.length - 1 && (points[i + 1]?.size ?? 0) < size) i++;
  const p1 = points[i];
  const p2 = points[i + 1];
  if (!p1 || !p2 || p2.size === p1.size) return first.spread;
  return p1.spread + ((size - p1.size) * (p2.spread - p1.spread)) / (p2.size - p1.size);
}

export function VapourText({
  children,
  texts,
  className,
  spread = 4,
  density = 6,
  vaporizeDuration = 2.4,
  fadeInDuration = 1.1,
  waitDuration = 2,
  direction = "left-to-right",
}: {
  children: ReactNode;
  /** Words to cycle through. Defaults to the text passed as children. */
  texts?: string[];
  className?: string;
  /** How far the particles drift as they dissolve. */
  spread?: number;
  /** 0-10: how much of the text lingers before it disappears. */
  density?: number;
  vaporizeDuration?: number;
  fadeInDuration?: number;
  waitDuration?: number;
  direction?: "left-to-right" | "right-to-left";
}) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const boundsRef = useRef({ left: 0, right: 0, width: 0 });
  const phaseRef = useRef<Phase>("vaporizing");
  const progressRef = useRef(0);
  const fadeRef = useRef(0);
  const waitStartRef = useRef(0);
  const indexRef = useRef(0);
  const dprRef = useRef(1);
  const driftRef = useRef(1);
  const densityRef = useRef(0.6);
  const [ready, setReady] = useState(false);

  const words = texts && texts.length ? texts : [String(children)];
  const wordsRef = useRef(words);
  wordsRef.current = words;

  const vaporizeMs = Math.max(200, vaporizeDuration * 1000);
  const fadeInMs = Math.max(100, fadeInDuration * 1000);
  const waitMs = Math.max(0, waitDuration * 1000);
  densityRef.current = Math.min(1, Math.max(0.05, density / 10));

  /** Draw the current word, sample its pixels and build the particle field. */
  const setup = useCallback(() => {
    const wrapper = wrapperRef.current;
    const textEl = textRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !textEl || !canvas) return false;

    const box = wrapper.getBoundingClientRect();
    if (!box.width || !box.height) return false;

    const dpr = Math.min(2, (window.devicePixelRatio || 1) * 1.5);
    dprRef.current = dpr;

    const style = window.getComputedStyle(textEl);
    const fontSize = parseFloat(style.fontSize) || 40;
    const parent = wrapper.parentElement;
    const [r, g, b] = toRgb(
      parent ? window.getComputedStyle(parent).color : style.color,
    );

    driftRef.current = spreadForFontSize(fontSize) * spread * dpr;

    canvas.style.width = `${box.width}px`;
    canvas.style.height = `${box.height}px`;
    canvas.width = Math.max(1, Math.floor(box.width * dpr));
    canvas.height = Math.max(1, Math.floor(box.height * dpr));

    const ctx = canvas.getContext("2d");
    if (!ctx) return false;

    const word = wordsRef.current[indexRef.current % wordsRef.current.length] ?? "";
    canvas.dataset["text"] = word;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${fontSize * dpr}px ${style.fontFamily}`;
    const measuredWidth = ctx.measureText(word).width;
    if (measuredWidth > canvas.width) {
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${(fontSize * dpr * canvas.width) / measuredWidth}px ${style.fontFamily}`;
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.imageSmoothingEnabled = true;
    ctx.fillText(word, 0, canvas.height / 2);

    const metrics = ctx.measureText(word);
    boundsRef.current = { left: 0, right: metrics.width, width: metrics.width };

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    // Keep the particle field light enough to animate smoothly on a phone.
    const sampleRate = Math.max(
      1,
      Math.round(Math.sqrt((canvas.width * canvas.height) / 45000)),
    );
    const particles: Particle[] = [];
    for (let y = 0; y < canvas.height; y += sampleRate) {
      for (let x = 0; x < canvas.width; x += sampleRate) {
        const alpha = data[(y * canvas.width + x) * 4 + 3];
        if (!alpha) continue;
        const originalAlpha = Math.min(1, (alpha / 255) * (sampleRate / dpr) * 1.6);
        particles.push({
          x,
          y,
          originalX: x,
          originalY: y,
          r,
          g,
          b,
          originalAlpha,
          opacity: originalAlpha,
          velocityX: 0,
          velocityY: 0,
          speed: 0,
          size: sampleRate,
          shouldFadeQuickly: false,
        });
      }
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particlesRef.current = particles;
    return particles.length > 0;
  }, [density, spread]);

  /** Reset motion state so the word can reform from scratch. */
  const reset = useCallback(() => {
    particlesRef.current.forEach((p) => {
      p.x = p.originalX;
      p.y = p.originalY;
      p.opacity = p.originalAlpha;
      p.velocityX = 0;
      p.velocityY = 0;
      p.speed = 0;
      p.shouldFadeQuickly = false;
    });
  }, []);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let drawn = false;
    const build = () => {
      const ok = setup();
      if (ok) {
        drawn = true;
        setReady(true);
        if (reduced) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particlesRef.current.forEach((p) => {
              ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.originalAlpha})`;
              ctx.fillRect(p.originalX, p.originalY, p.size, p.size);
            });
          }
        }
      }
      return ok;
    };

    const timers: number[] = [];
    if (!build()) {
      // Layout or webfonts may still be settling; retry a couple of times.
      timers.push(
        window.setTimeout(build, 120),
        window.setTimeout(build, 700),
        window.setTimeout(build, 1600),
      );
    }
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(() => {
        if (!drawn) build();
      });
    }

    if (reduced) {
      return () => timers.forEach((t) => window.clearTimeout(t));
    }

    let frame = 0;
    let last = performance.now();
    let visible = true;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = !!entry?.isIntersecting;
      },
      { rootMargin: "80px" },
    );
    observer.observe(wrapper);

    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || !particlesRef.current.length) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (phaseRef.current === "vaporizing") {
        progressRef.current += (dt * 1000 * 100) / vaporizeMs;
        const progress = Math.min(100, progressRef.current);
        const bounds = boundsRef.current;
        const wave =
          direction === "left-to-right"
            ? bounds.left + (bounds.width * progress) / 100
            : bounds.right - (bounds.width * progress) / 100;

        let allGone = true;
        particlesRef.current.forEach((p) => {
          const reached =
            direction === "left-to-right"
              ? p.originalX <= wave
              : p.originalX >= wave;
          if (!reached) {
            allGone = false;
            return;
          }
          if (p.speed === 0) {
            const angle = Math.random() * Math.PI * 2;
            p.speed = (Math.random() + 0.5) * driftRef.current;
            p.velocityX = Math.cos(angle) * p.speed;
            p.velocityY = Math.sin(angle) * p.speed;
            p.shouldFadeQuickly = Math.random() > densityRef.current;
          }
          if (p.shouldFadeQuickly) {
            p.opacity = Math.max(0, p.opacity - dt);
          } else {
            const dx = p.originalX - p.x;
            const dy = p.originalY - p.y;
            const distance = Math.hypot(dx, dy);
            const damping = Math.max(
              0.95,
              1 - distance / (100 * driftRef.current),
            );
            p.velocityX =
              (p.velocityX + (Math.random() - 0.5) * driftRef.current * 3 + dx * 0.002) *
              damping;
            p.velocityY =
              (p.velocityY +
                (Math.random() - 0.5) * driftRef.current * 3 +
                dy * 0.002 -
                dt * 6) *
              damping;
            p.x += p.velocityX * dt * 26;
            p.y += p.velocityY * dt * 16;
            p.opacity = Math.max(
              0,
              p.opacity - dt * 0.25 * (2000 / vaporizeMs),
            );
          }
          if (p.opacity > 0.01) allGone = false;
        });

        particlesRef.current.forEach((p) => {
          if (p.opacity <= 0) return;
          ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.opacity})`;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        });

        if (progressRef.current >= 100 && allGone) {
          indexRef.current = (indexRef.current + 1) % wordsRef.current.length;
          setup();
          phaseRef.current = "fadingIn";
          fadeRef.current = 0;
        }
        return;
      }

      if (phaseRef.current === "fadingIn") {
        fadeRef.current += (dt * 1000) / fadeInMs;
        const t = Math.min(1, fadeRef.current);
        particlesRef.current.forEach((p) => {
          const opacity = t * p.originalAlpha;
          ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${opacity})`;
          ctx.fillRect(p.originalX, p.originalY, p.size, p.size);
        });
        if (fadeRef.current >= 1) {
          phaseRef.current = "waiting";
          waitStartRef.current = now;
        }
        return;
      }

      particlesRef.current.forEach((p) => {
        ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.originalAlpha})`;
        ctx.fillRect(p.originalX, p.originalY, p.size, p.size);
      });
      if (now - waitStartRef.current >= waitMs) {
        reset();
        progressRef.current = 0;
        phaseRef.current = "vaporizing";
      }
    };

    frame = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (setup()) {
        reset();
        progressRef.current = 0;
        phaseRef.current = "vaporizing";
      }
    });
    resizeObserver.observe(wrapper);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [
    direction,
    fadeInMs,
    reset,
    setup,
    vaporizeMs,
    waitMs,
    words.length,
  ]);

  return (
    <span ref={wrapperRef} className={cn("relative inline-grid max-w-full", className)}>
      <span
        ref={textRef}
        style={ready ? { color: "transparent" } : undefined}
        className="col-start-1 row-start-1 transition-colors duration-300"
      >
        {children}
      </span>
      {words.map((word, index) => (
        <span
          key={`${index}-${word}`}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 whitespace-nowrap"
        >
          {word}
        </span>
      ))}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </span>
  );
}

export default VapourText;
