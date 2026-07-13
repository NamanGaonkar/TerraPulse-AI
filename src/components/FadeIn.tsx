import React from 'react';
import { motion } from 'framer-motion';

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  /** Whether to trigger based on scroll (default false = mount animation) */
  scrollTrigger?: boolean;
  /** Direction: 'up', 'down', 'left', 'right', or 'none' */
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: number;
}

const directionOffset: Record<string, { x: number; y: number }> = {
  up: { x: 0, y: 40 },
  down: { x: 0, y: -40 },
  left: { x: 40, y: 0 },
  right: { x: -40, y: 0 },
  none: { x: 0, y: 0 },
};

const FadeIn: React.FC<FadeInProps> = ({
  children,
  delay = 0,
  duration = 0.8,
  className = '',
  scrollTrigger = false,
  direction = 'up',
  distance = 40,
}) => {
  const offset = directionOffset[direction] || directionOffset.up;

  if (scrollTrigger) {
    return (
      <motion.div
        className={className}
        initial={{
          opacity: 0,
          x: offset.x * (distance / 40),
          y: offset.y * (distance / 40),
        }}
        whileInView={{
          opacity: 1,
          x: 0,
          y: 0,
        }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{
          duration,
          delay,
          ease: [0.25, 0.1, 0.25, 1],
        }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0,
        x: offset.x * (distance / 40),
        y: offset.y * (distance / 40),
      }}
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
      }}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.1, 0.25, 1],
      }}
    >
      {children}
    </motion.div>
  );
};

export default FadeIn;
