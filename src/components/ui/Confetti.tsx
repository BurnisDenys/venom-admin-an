"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type HTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

export type ConfettiOptions = {
  particleCount?: number;
  spread?: number;
  origin?: { x?: number; y?: number };
  colors?: string[];
};

export type ConfettiRef = {
  fire: (options?: ConfettiOptions) => void;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  shape: "rect" | "circle";
};

const DEFAULT_COLORS = ["#0b63f6", "#3d86ff", "#12b76a", "#f79009", "#05163f", "#93c5fd"];

type ConfettiProps = HTMLAttributes<HTMLCanvasElement> & {
  autoFire?: boolean;
  options?: ConfettiOptions;
};

export const Confetti = forwardRef<ConfettiRef, ConfettiProps>(function Confetti(
  { className, autoFire = false, options, ...props },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const next: Particle[] = [];
    for (const p of particlesRef.current) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16; // gentle gravity
      p.vx *= 0.985; // air drag
      p.rotation += p.rotationSpeed;
      p.opacity -= 0.008;

      if (p.opacity > 0.02 && p.y < canvas.height + 24) {
        next.push(p);
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        }
        ctx.restore();
      }
    }

    particlesRef.current = next;
    if (next.length > 0) {
      rafRef.current = window.requestAnimationFrame(animate);
    } else {
      rafRef.current = null;
    }
  }, []);

  const fire = useCallback(
    (opts?: ConfettiOptions) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width;
        canvas.height = rect.height;
      }

      const count = opts?.particleCount ?? options?.particleCount ?? 46;
      const spread = opts?.spread ?? options?.spread ?? 78;
      const originX = (opts?.origin?.x ?? options?.origin?.x ?? 0.5) * canvas.width;
      const originY = (opts?.origin?.y ?? options?.origin?.y ?? 0.35) * canvas.height;
      const colors = opts?.colors ?? options?.colors ?? DEFAULT_COLORS;

      const spreadRad = (spread * Math.PI) / 180;
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * spreadRad;
        const speed = 3.2 + Math.random() * 5.6;
        particlesRef.current.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 5,
          color: colors[i % colors.length],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.22,
          opacity: 1,
          shape: i % 3 === 0 ? "circle" : "rect",
        });
      }

      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(animate);
      }
    },
    [animate, options]
  );

  useImperativeHandle(ref, () => ({ fire }), [fire]);

  useEffect(() => {
    if (!autoFire) return;
    const timer = window.setTimeout(() => {
      fire();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [autoFire, fire]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 size-full", className)}
      {...props}
    />
  );
});
