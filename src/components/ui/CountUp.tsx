/**
 * Animated integer (M1 score reveal, M6 basket change). Custom with Motion animate() on a motion
 * value instead of React Bits CountUp (no extra dependency). The animated text is aria-hidden;
 * the caller renders the final value in a visually hidden sibling. Reduced motion: final value at once.
 */
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

export function CountUp({
  value,
  from,
  play = true,
  format = (n: number) => String(n),
  className,
}: {
  value: number;
  /** Start value; defaults to 0 on first play and to the previous value afterwards. */
  from?: number;
  play?: boolean;
  format?: (n: number) => string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(() => (play && !reduce ? (from ?? 0) : value));
  const last = useRef(play && !reduce ? (from ?? 0) : value);

  useEffect(() => {
    if (!play || reduce) {
      last.current = value;
      setShown(value);
      return;
    }
    const controls = animate(last.current, value, {
      duration: 0.5,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => setShown(value),
    });
    last.current = value;
    return () => controls.stop();
  }, [value, play, reduce]);

  return (
    <span aria-hidden="true" className={className}>
      {format(shown)}
    </span>
  );
}
