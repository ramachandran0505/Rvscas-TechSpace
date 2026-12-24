import { Fragment, useEffect, useRef } from 'react';

const canHoverFine = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Lightweight, battery-friendly Digital Campus constellation canvas for desktop & tablet hero.
 * Pauses automatically when off-screen, when tab is hidden, or under prefers-reduced-motion.
 */
export function DigitalConstellation() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const width = window.innerWidth;
    if (reduced || width < 768) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const nodeCount = width >= 1200 ? 22 : 14;
    const maxDist = width >= 1200 ? 140 : 115;
    const maxDistSq = maxDist * maxDist;
    let raf = 0;
    let inView = true;
    let tabVisible = document.visibilityState !== 'hidden';
    let w = 0;
    let h = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const nodes = Array.from({ length: nodeCount }, (_, i) => ({
      x: Math.random() * (w || 1000),
      y: Math.random() * (h || 500),
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: i % 4 === 0 ? 2.2 : 1.5,
      amber: i % 3 === 0,
    }));

    const draw = () => {
      if (!inView || !tabVisible) {
        raf = 0;
        return;
      }
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxDistSq) {
            const alpha = (1 - Math.sqrt(distSq) / maxDist) * 0.22;
            ctx.strokeStyle = a.amber || b.amber
              ? `rgba(250, 174, 83, ${alpha})`
              : `rgba(255, 255, 255, ${alpha * 0.75})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = a.amber ? 'rgba(250, 174, 83, 0.55)' : 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = window.requestAnimationFrame(draw);
    };

    const start = () => {
      if (!raf && inView && tabVisible) {
        raf = window.requestAnimationFrame(draw);
      }
    };

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          ([entry]) => {
            inView = entry.isIntersecting;
            if (inView) start();
          },
          { threshold: 0.05 }
        )
      : null;
    io?.observe(canvas);

    const onVis = () => {
      tabVisible = document.visibilityState !== 'hidden';
      if (tabVisible) start();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', resize, { passive: true });
    const bootTimer = window.setTimeout(start, 350);

    return () => {
      window.clearTimeout(bootTimer);
      if (raf) window.cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-constellation" aria-hidden="true" />;
}

/**
 * Word-by-word heading reveal that keeps text immediately visible (never blocks FCP/LCP).
 */
export function WordReveal({ text, startIndex = 0 }) {
  const words = text.trim().split(/\s+/);
  return (
    <>
      {words.map((word, idx) => (
        <Fragment key={`${word}-${idx}`}>
          <span
            className="word-reveal"
            style={{ '--wi': startIndex + idx }}
          >
            {word}
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </>
  );
}

/**
 * Interactive 3D tilt + pointer spotlight card for desktop fine-pointer devices.
 * Uses CSS custom properties via rAF with zero React state updates.
 */
export function TiltCard({ as: Tag = 'article', className = '', style, children, ...rest }) {
  const ref = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
  }, []);

  const onPointerMove = (e) => {
    if (!canHoverFine()) return;
    const el = ref.current;
    if (!el) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const rx = ((x / rect.width) - 0.5) * 6;
      const ry = ((y / rect.height) - 0.5) * -6;
      el.style.setProperty('--mx', `${Math.round(x)}px`);
      el.style.setProperty('--my', `${Math.round(y)}px`);
      el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    });
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <Tag
      ref={ref}
      className={`tilt-card ${className}`.trim()}
      style={style}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Subtle magnetic hover handlers for primary desktop buttons.
 */
export function useMagnetic(strength = 0.18) {
  const ref = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
  }, []);

  const onPointerMove = (e) => {
    if (!canHoverFine()) return;
    const el = ref.current;
    if (!el) return;
    const cx = e.clientX;
    const cy = e.clientY;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const dx = Math.max(-8, Math.min(8, (cx - (r.left + r.width / 2)) * strength));
      const dy = Math.max(-6, Math.min(6, (cy - (r.top + r.height / 2)) * strength));
      el.style.setProperty('--bx', `${dx.toFixed(1)}px`);
      el.style.setProperty('--by', `${dy.toFixed(1)}px`);
    });
  };

  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    el.style.setProperty('--bx', '0px');
    el.style.setProperty('--by', '0px');
  };

  return { ref, onPointerMove, onPointerLeave };
}
