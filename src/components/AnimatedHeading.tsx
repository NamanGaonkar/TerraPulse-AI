import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface AnimatedHeadingProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  charDelay?: number;
  initialDelay?: number;
  transitionDuration?: number;
  /** Enable subtle parallax on mouse move */
  enableMouseParallax?: boolean;
}

const AnimatedHeading: React.FC<AnimatedHeadingProps> = ({
  text,
  className = '',
  style = {},
  charDelay = 30,
  initialDelay = 200,
  transitionDuration = 600,
  enableMouseParallax = false,
}) => {
  const [started, setStarted] = useState(false);
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), initialDelay);
    return () => clearTimeout(timer);
  }, [initialDelay]);

  useEffect(() => {
    if (!enableMouseParallax) return;
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setMouseX(x);
      setMouseY(y);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [enableMouseParallax]);

  const lines = text.split('\n');

  let charIndex = 0;

  return (
    <motion.h1
      className={className}
      style={{
        ...style,
        ...(enableMouseParallax
          ? {
              transform: `perspective(800px) rotateY(${mouseX * 2}deg) rotateX(${-mouseY * 2}deg)`,
              transition: 'transform 0.1s ease-out',
            }
          : {}),
      }}
    >
      {lines.map((line, lineIndex) => (
        <React.Fragment key={lineIndex}>
          {line.split('').map((char) => {
            const idx = charIndex++;
            const delay =
              lineIndex * line.length * charDelay + idx * charDelay;
            return (
              <motion.span
                key={idx}
                style={{
                  display: 'inline-block',
                  whiteSpace: 'pre',
                  willChange: 'transform, opacity',
                }}
                initial={{
                  opacity: 0,
                  x: -18,
                  filter: 'blur(4px)',
                }}
                animate={
                  started
                    ? {
                        opacity: 1,
                        x: 0,
                        filter: 'blur(0px)',
                      }
                    : {}
                }
                transition={{
                  duration: transitionDuration / 1000,
                  delay: delay / 1000,
                  ease: [0.25, 0.1, 0.25, 1],
                }}
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            );
          })}
          {lineIndex < lines.length - 1 && <br />}
        </React.Fragment>
      ))}
    </motion.h1>
  );
};

export default AnimatedHeading;
