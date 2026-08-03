import React from 'react';
import { motion } from 'framer-motion';
import { useParallax } from '../hooks/useParallax';

const ContactSection: React.FC = () => {
  const { ref, y, scale } = useParallax({ offset: [60, -60] });

  return (
    <section
      id="reach-us"
      ref={ref as React.RefObject<HTMLDivElement | null>}
      className="relative z-10 py-24 scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16">
        <motion.div
          style={{ y, scale }}
          className="max-w-xl mx-auto text-center"
        >
          {/* Heading */}
          <motion.h2
            className="text-4xl md:text-5xl mb-4 text-white"
            style={{ fontFamily: '"Instrument Serif", serif' }}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
          >
            Reach Us
          </motion.h2>

          {/* Description */}
          <motion.p
            className="text-sm text-white mb-10 leading-relaxed"
            style={{ fontFamily: 'Inter, sans-serif' }}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Built by{' '}
            <span className="text-white font-medium">Naman Gaonkar</span>
            , a full-stack developer crafting digital experiences.
          </motion.p>

          {/* Portfolio Button */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <a
              href="https://naman-gaonkar.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 !bg-white !text-black border border-white/80 px-8 py-3.5 rounded-lg text-sm font-semibold shadow-lg hover:bg-gray-100 transition-all duration-200 no-underline"
              style={{ fontFamily: 'Inter, sans-serif' }}
            >
              View Portfolio & Projects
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
                <path d="M7 17l9.2-9.2M17 17V7H7" />
              </svg>
            </a>
          </motion.div>

          {/* Footer */}
          <motion.p
            className="text-xs mt-16 text-white"
            style={{ fontFamily: 'Inter, sans-serif' }}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            © {new Date().getFullYear()} TerraPulse. Data for a breathing planet.
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
};

export default ContactSection;
