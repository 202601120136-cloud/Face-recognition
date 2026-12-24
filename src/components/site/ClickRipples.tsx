"use client";

import { useEffect, useState } from "react";

type Ripple = {
  id: number;
  x: number;
  y: number;
  size: number;
  tone: "blue" | "red";
};

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input[type="checkbox"], input[type="radio"], label[for], summary, [data-ripple]';

export function ClickRipples() {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  useEffect(() => {
    let counter = 0;

    const handlePointerDown = (event: PointerEvent) => {
      if (typeof window === "undefined") return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

      const target = event.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
      if (!interactive) return;

      const rect = interactive.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height, 48) * 1.9;
      const tone: Ripple["tone"] =
        interactive.dataset.ripple === "red" ||
        interactive.classList.contains("btn-danger") ||
        interactive.matches('[data-variant="destructive"]')
          ? "red"
          : "blue";

      const id = ++counter;
      const ripple: Ripple = { id, x: event.clientX, y: event.clientY, size, tone };

      setRipples((current) => [...current, ripple]);
      window.setTimeout(() => {
        setRipples((current) => current.filter((item) => item.id !== id));
      }, 720);
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden" aria-hidden="true">
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className={`ripple-bubble ${ripple.tone === "red" ? "is-red" : "is-blue"}`}
          style={{ left: ripple.x, top: ripple.y, width: ripple.size, height: ripple.size }}
        />
      ))}
    </div>
  );
}
