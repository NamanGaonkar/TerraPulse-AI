import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import AnimatedHeading from './AnimatedHeading';
import { useAuth } from './AuthContext';

const HeroSection: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  // Parallax layers
  const subheadingY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const buttonY = useTransform(scrollYProgress, [0, 1], [0, 30]);

  return (
    <section
      ref={sectionRef}
      className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 md:px-12 lg:px-16 text-center overflow-hidden"
    >
      {/* Main content container */}
      <div className="w-full">
        {/* Main Tagline */}
        <AnimatedHeading
          text="Data for a breathing planet."
          className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-normal max-w-5xl mx-auto px-2"
          style={{
            fontFamily: '"Instrument Serif", serif',
            color: '#ffffff',
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
          }}
          charDelay={25}
          initialDelay={200}
          transitionDuration={600}
        />

        {/* Subheading tagline */}
        <motion.div style={{ y: subheadingY }}>
          <p
            className="text-base sm:text-lg md:text-xl text-white mt-8 max-w-2xl mx-auto leading-relaxed"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            Monitoring micro-environmental shifts, logging biodiversity, and
            building digital havens for a sustainable future.
          </p>
        </motion.div>

        {/* Get Started Button - immediately visible, solid white style */}
        <motion.div style={{ y: buttonY }} className="mt-10">
          <Link
            to={user ? '/dashboard' : '/signup'}
            className="inline-flex items-center gap-2 !bg-white !text-black px-8 py-3.5 rounded-lg text-sm font-medium hover:bg-gray-100 transition-all duration-200 no-underline"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            {user ? 'Go to Dashboard' : 'Get Started'}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </motion.div>
      </div>

      {/* Scroll indicator */}        <motion.div
        className="absolute bottom-10 left-1/2 -translate-x-1/2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.5 }}
        style={{
          y: useTransform(scrollYProgress, [0, 0.2], [0, 40]),
          opacity: useTransform(scrollYProgress, [0, 0.2], [1, 0]),
        }}
      >
        <motion.div
          className="w-6 h-10 border border-white/20 rounded-full flex items-start justify-center p-1.5"
          animate={{ opacity: [0.3, 0.8, 0.3] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <motion.div
            className="w-1.5 h-1.5 bg-white/60 rounded-full"
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
