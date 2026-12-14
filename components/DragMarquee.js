"use client";

import { useEffect, useRef } from "react";

// Auto-scrolling logo strip that can also be moved by hand: drag with the
// mouse, swipe on touch, or scroll sideways on a trackpad. Auto-scroll pauses
// while the visitor interacts and resumes shortly after. The strip holds two
// identical tracks so it loops seamlessly in both directions.
const SPEED = 0.6; // px per frame (~36px/s)
const RESUME_MS = 2500;

export default function DragMarquee({ children, label }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf;
    let paused = false;
    let resumeTimer;
    let dragging = false;
    let moved = 0;
    let startX = 0;
    let startScroll = 0;
    let pos = el.scrollLeft;

    const half = () => el.scrollWidth / 2;
    const wrap = () => {
      const h = half();
      if (!h) return;
      if (el.scrollLeft >= h) el.scrollLeft -= h;
      else if (el.scrollLeft <= 0) el.scrollLeft += h;
    };
    const pause = () => {
      paused = true;
      clearTimeout(resumeTimer);
    };
    const resumeSoon = () => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        paused = false;
        pos = el.scrollLeft;
      }, RESUME_MS);
    };

    const loop = () => {
      if (!paused && !reduced) {
        pos += SPEED;
        if (pos >= half()) pos -= half();
        el.scrollLeft = pos;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onScroll = () => {
      wrap();
      if (paused) pos = el.scrollLeft;
    };
    const onPointerDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true;
      moved = 0;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      pause();
    };
    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 5) el.classList.add("is-dragging");
      el.scrollLeft = startScroll - dx;
    };
    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove("is-dragging");
      resumeSoon();
    };
    const onClickCapture = (e) => {
      if (moved > 5) {
        e.preventDefault();
        e.stopPropagation();
        moved = 0;
      }
    };
    const onHold = () => pause();
    const onRelease = () => resumeSoon();

    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    el.addEventListener("click", onClickCapture, true);
    el.addEventListener("pointerenter", onHold);
    el.addEventListener("pointerleave", onRelease);
    el.addEventListener("touchstart", onHold, { passive: true });
    el.addEventListener("touchend", onRelease, { passive: true });
    el.addEventListener("wheel", () => { pause(); resumeSoon(); }, { passive: true });
    el.addEventListener("focusin", onHold);
    el.addEventListener("focusout", onRelease);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(resumeTimer);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  return (
    <div className="sm-drag-marquee" ref={ref} aria-label={label} role="region">
      <div className="sm-drag-marquee-move">{children}</div>
    </div>
  );
}
