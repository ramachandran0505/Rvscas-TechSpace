import { useEffect, useState } from 'react';

export default function RotatingText({ words = [], interval = 3000, paused = false, className = '' }) {
  const [{ index, prevIndex }, setCycle] = useState({ index: 0, prevIndex: null });
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' && document.visibilityState === 'hidden'
  );
  const [selfPaused, setSelfPaused] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return undefined;
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (words.length < 2 || reducedMotion || tabHidden || paused || selfPaused) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setCycle((c) => ({
        prevIndex: c.index,
        index: (c.index + 1) % words.length,
      }));
    }, interval);
    return () => window.clearInterval(timer);
  }, [words.length, interval, reducedMotion, tabHidden, paused, selfPaused]);

  if (!words.length) return null;

  const activeIndex = reducedMotion ? 0 : index % words.length;

  return (
    <span
      className={`rotating-wrap${className ? ` ${className}` : ''}`}
      onMouseEnter={() => setSelfPaused(true)}
      onMouseLeave={() => setSelfPaused(false)}
      onFocus={() => setSelfPaused(true)}
      onBlur={() => setSelfPaused(false)}
    >
      <span className="sr-only">{words.join(', ')}.</span>
      <span className="rotating-text" aria-hidden="true">
        {words.map((word, i) => {
          let stateClass = 'is-waiting';
          if (i === activeIndex) stateClass = 'is-active';
          else if (!reducedMotion && i === prevIndex) stateClass = 'is-exiting';
          return (
            <span key={word} className={`rotating-word ${stateClass}`}>
              {word}
            </span>
          );
        })}
      </span>
    </span>
  );
}
