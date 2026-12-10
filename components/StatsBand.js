"use client";

import { useEffect, useRef, useState } from "react";

// The numbers appear one after another and each ticks up through its last few
// steps. The server renders the final values (crawlers, no-JS).
const STEPS = 5;
const STEP_MS = 450;
const STAGGER_MS = 1100;

function Stat({ stat, index, phase }) {
  const from = Math.max(0, stat.value - STEPS);
  const [shown, setShown] = useState(stat.value);

  useEffect(() => {
    if (phase === "static") return;
    setShown(from);
    if (phase !== "running") return;

    let timer;
    const tick = (current) => {
      if (current >= stat.value) return;
      timer = setTimeout(() => {
        setShown(current + 1);
        tick(current + 1);
      }, STEP_MS);
    };
    const start = setTimeout(() => tick(from), index * STAGGER_MS);

    return () => {
      clearTimeout(start);
      clearTimeout(timer);
    };
  }, [phase, from, index, stat.value]);

  return (
    <div className={`sm-stat sm-stat-${stat.key}`} style={{ transitionDelay: `${index * STAGGER_MS}ms` }}>
      <dt>{stat.label}</dt>
      <dd>
        <span className="sm-heavy" aria-hidden="true">{shown.toLocaleString("en-US")}</span>
        <span className="sm-visually-hidden">{stat.value.toLocaleString("en-US")}</span>
      </dd>
    </div>
  );
}

export default function StatsBand({ stats }) {
  const ref = useRef(null);
  const [phase, setPhase] = useState("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    setPhase("waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setPhase("running");
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} id="numbers" className={`sm-stats is-${phase}`} aria-label="Surfmate in numbers">
      <dl className="sm-container sm-stats-grid">
        {stats.map((stat, index) => (
          <Stat key={stat.key} stat={stat} index={index} phase={phase} />
        ))}
      </dl>
    </section>
  );
}
