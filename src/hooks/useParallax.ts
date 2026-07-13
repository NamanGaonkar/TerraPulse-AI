import { useScroll, useTransform, MotionValue } from 'framer-motion';
import { useRef } from 'react';

interface ParallaxOptions {
  /** Offset range: e.g. [200, -200] moves element from 200px down to 200px up */
  offset?: [number, number];
  /** Optional custom input range [start, end] as scroll progress (0–1). Default [0, 1] */
  inputRange?: [number, number];
}

interface UseParallaxReturn {
  ref: React.RefObject<HTMLElement | null>;
  y: MotionValue<number>;
  opacity: MotionValue<number>;
  scale: MotionValue<number>;
}

/**
 * useParallax - A hook that returns scroll-linked motion values
 * for parallax translation, opacity fade, and scale effects.
 */
export function useParallax({
  offset = [100, -100],
  inputRange: customRange,
}: ParallaxOptions = {}): UseParallaxReturn {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const inputRange = customRange ?? [0, 1];

  const y = useTransform(scrollYProgress, inputRange, offset);
  const opacity = useTransform(scrollYProgress, inputRange, [0.3, 1]);
  const scale = useTransform(scrollYProgress, inputRange, [0.92, 1]);

  return { ref, y, opacity, scale };
}

/**
 * useScrollReveal - A simpler hook for scroll-triggered fade+rise
 */
export function useScrollReveal(threshold = 0.15) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end end'],
  });

  const opacity = useTransform(
    scrollYProgress,
    [0, threshold, 1],
    [0, 0, 1]
  );
  const y = useTransform(scrollYProgress, [0, threshold, 1], [60, 0, 0]);
  const scale = useTransform(scrollYProgress, [0, threshold, 1], [0.95, 1, 1]);

  return { ref, opacity, y, scale };
}
