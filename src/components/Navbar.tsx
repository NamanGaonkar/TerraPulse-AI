import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';

const Navbar: React.FC = () => {
  const { scrollY } = useScroll();

  // Create full CSS string motion values for reactive updates
  const navBackground = useTransform(
    scrollY,
    [0, 100],
    ['rgba(0, 0, 0, 0.4)', 'rgba(0, 0, 0, 0.8)']
  );
  const navBlur = useTransform(
    scrollY,
    [0, 100],
    ['blur(4px)', 'blur(12px)']
  );
  const navBorder = useTransform(
    scrollY,
    [0, 100],
    ['1px solid rgba(255,255,255,0.1)', '1px solid rgba(255,255,255,0.25)']
  );
  const navShadow = useTransform(
    scrollY,
    [0, 200],
    ['0 0 0 rgba(0,0,0,0)', '0 4px 30px rgba(0,0,0,0.3)']
  );

  return (
    <motion.nav className="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 md:px-12 lg:px-16 pt-6">
      <motion.div
        className="rounded-xl px-3 md:px-4 py-2 flex items-center max-w-7xl mx-auto"
        style={{
          background: navBackground,
          backdropFilter: navBlur,
          WebkitBackdropFilter: navBlur,
          border: navBorder,
          boxShadow: navShadow,
        }}
      >
        {/* Logo */}
        <Link
          to="/"
          className="text-xl sm:text-2xl font-semibold tracking-tight no-underline text-white flex-shrink-0"
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          <motion.span
            whileHover={{ scale: 1.02 }}
            transition={{ duration: 0.2 }}
          >
            TerraPulse
          </motion.span>
        </Link>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Right-side buttons */}
        <ul className="flex items-center gap-2 sm:gap-3">
          <li>
            <motion.a
              href="#about"
              className="inline-block px-3 sm:px-5 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-white border border-white/20 transition-all duration-200 no-underline whitespace-nowrap"
              style={{ fontFamily: 'Inter, sans-serif' }}
              whileHover={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                scale: 1.02,
              }}
              whileTap={{ scale: 0.98 }}
            >
              About
            </motion.a>
          </li>
          <li>
            <motion.a
              href="#reach-us"
              className="inline-block px-3 sm:px-5 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-white border border-white/20 transition-all duration-200 no-underline whitespace-nowrap"
              style={{ fontFamily: 'Inter, sans-serif' }}
              whileHover={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                scale: 1.02,
              }}
              whileTap={{ scale: 0.98 }}
            >
              Reach Us
            </motion.a>
          </li>
        </ul>
      </motion.div>
    </motion.nav>
  );
};

export default Navbar;
