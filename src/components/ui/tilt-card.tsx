"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface Tilt3DCardProps extends React.HTMLAttributes<HTMLDivElement> {
  maxTiltDeg?: number;
  glare?: boolean;
  disabled?: boolean;
  bodyClassName?: string;
}

/**
 * Interactive 3D Perspective Tilt Card:
 * - Updates CSS variables (--rx, --ry, --glare-x, --glare-y) via requestAnimationFrame
 * - Keeps motion strictly on the compositor thread (rotateX/rotateY + opacity)
 * - Automatically disables spatial rotation when prefers-reduced-motion: reduce is active
 */
export function Tilt3DCard({
  maxTiltDeg = 7.5,
  glare = true,
  disabled = false,
  className,
  bodyClassName,
  children,
  style,
  ...props
}: Tilt3DCardProps) {
  const bodyRef = React.useRef<HTMLDivElement | null>(null);
  const rafRef = React.useRef<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const el = bodyRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pctX = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
    const pctY = Math.max(0, Math.min(1, y / Math.max(1, rect.height)));

    const rotateY = (pctX - 0.5) * 2 * maxTiltDeg;
    const rotateX = (0.5 - pctY) * 2 * maxTiltDeg;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
      el.style.setProperty("--glare-x", `${(pctX * 100).toFixed(1)}%`);
      el.style.setProperty("--glare-y", `${(pctY * 100).toFixed(1)}%`);
      el.style.setProperty("--glare-opacity", "1");
    });
  };

  const handlePointerLeave = () => {
    const el = bodyRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--glare-opacity", "0");
  };

  React.useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      className={cn("tilt-3d-stage", className)}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={style}
      {...props}
    >
      <div ref={bodyRef} className={cn("tilt-3d-body h-full", bodyClassName)}>
        {children}
        {glare ? <div aria-hidden="true" className="tilt-3d-glare" /> : null}
      </div>
    </div>
  );
}
