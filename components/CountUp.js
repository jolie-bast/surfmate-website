"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 1800;

// Renders the final number on the server (crawlers, no-JS), then counts up from
// zero the first time it scrolls into view.
export default function CountUp({ value, className }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame;
    setShown(0);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const startedAt = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, Math.max(0, (now - startedAt) / DURATION_MS));
          setShown(Math.round(value * (1 - (1 - progress) ** 3)));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">{shown.toLocaleString("en-US")}</span>
      <span className="sm-visually-hidden">{value.toLocaleString("en-US")}</span>
    </span>
  );
}
