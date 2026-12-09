import { animate, useMotionValue, useTransform, motion, useReducedMotion } from 'framer-motion';
import { useEffect } from 'react';

export function AnimatedNumber({ value, className = '' }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const rounded = useTransform(mv, (v) => Math.round(v).toString());
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: 0.6, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [value, mv, reduce]);
  return <motion.span className={`tabular-nums ${className}`}>{rounded}</motion.span>;
}
