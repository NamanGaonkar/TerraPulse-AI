import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

interface Orb {
  id: number;
  size: number;
  x: number;
  y: number;
  duration: number;
  color: string;
  blur: number;
}

const ORB_COLORS = [
  'rgba(59, 130, 246, 0.12)',
  'rgba(139, 92, 246, 0.10)',
  'rgba(16, 185, 129, 0.08)',
];

const AmbientBackground: React.FC = () => {
  const orbs = useMemo<Orb[]>(() => {
    const items: Orb[] = [];
    for (let i = 0; i < 5; i++) {
      items.push({
        id: i,
        size: 200 + Math.random() * 300,
        x: Math.random() * 100,
        y: Math.random() * 100,
        duration: 20 + Math.random() * 15,
        color: ORB_COLORS[i % ORB_COLORS.length],
        blur: 100 + Math.random() * 100,
      });
    }
    return items;
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Gradient mesh background */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background: `
            radial-gradient(ellipse 80% 60% at 20% 20%, rgba(59,130,246,0.10) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 80%, rgba(139,92,246,0.08) 0%, transparent 60%)
          `,
        }}
      />

      {/* Floating Orbs */}
      {orbs.map((orb) => (
        <motion.div
          key={orb.id}
          className="absolute rounded-full"
          style={{
            width: orb.size,
            height: orb.size,
            left: `${orb.x}%`,
            top: `${orb.y}%`,
            background: `radial-gradient(circle, ${orb.color} 0%, transparent 70%)`,
            filter: `blur(${orb.blur}px)`,
            willChange: 'transform',
          }}
          animate={{
            x: [0, 20, -15, 25, -10, 0],
            y: [0, -30, 15, -20, 25, 0],
            scale: [1, 1.05, 0.95, 1.03, 0.97, 1],
          }}
          transition={{
            duration: orb.duration,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
};

export default AmbientBackground;
