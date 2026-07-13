import React, { useEffect, useState, useCallback } from 'react';
import { motion, useSpring } from 'framer-motion';

interface MousePosition {
  x: number;
  y: number;
}

const MouseGlow: React.FC = () => {
  const [mousePos, setMousePos] = useState<MousePosition>({ x: -500, y: -500 });
  const [isVisible, setIsVisible] = useState(false);

  const springX = useSpring(0, { stiffness: 50, damping: 20 });
  const springY = useSpring(0, { stiffness: 50, damping: 20 });

  const handleMouseMove = useCallback((e: MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
    setIsVisible(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setIsVisible(false);
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [handleMouseMove, handleMouseLeave]);

  useEffect(() => {
    springX.set(mousePos.x);
    springY.set(mousePos.y);
  }, [mousePos, springX, springY]);

  return (
    <motion.div
      className="fixed pointer-events-none z-40"
      style={{
        left: springX,
        top: springY,
        width: 600,
        height: 600,
        translateX: '-50%',
        translateY: '-50%',
        background:
          'radial-gradient(circle, rgba(59,130,246,0.08) 0%, rgba(139,92,246,0.05) 30%, transparent 70%)',
        willChange: 'transform',
      }}
      animate={{ opacity: isVisible ? 1 : 0 }}
      transition={{ opacity: { duration: 0.5 } }}
    />
  );
};

export default MouseGlow;
