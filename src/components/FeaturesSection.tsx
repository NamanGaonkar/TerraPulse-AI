import React from 'react';
import { motion } from 'framer-motion';
import { useParallax, useScrollReveal } from '../hooks/useParallax';

interface Feature {
  title: string;
  description: string;
  details: string[];
  gradient: string;
}

const features: Feature[] = [
  {
    title: 'Impact Logs',
    description: 'Record micro-environmental shifts in real-time with precision sensor data.',
    gradient: 'from-blue-500/20 via-blue-500/5 to-transparent',
    details: [
      'Track temperature, humidity, air quality, and soil moisture across multiple zones',
      'Automatic timestamping and geo-tagging for every data point collected',
      'Export logs in CSV, JSON, or PDF formats for external analysis',
      'Visualize historical trends with interactive time-series graphs',
      'Set custom logging intervals from 30 seconds to 24 hours',
    ],
  },
  {
    title: 'Alert Thresholds',
    description: 'Automated tracking for air quality and biodiversity spikes.',
    gradient: 'from-purple-500/20 via-purple-500/5 to-transparent',
    details: [
      'Define custom thresholds for AQI, CO2, temperature, and humidity levels',
      'AI-driven anomaly detection flags irregular patterns before they escalate',
      'Escalation protocols trigger automated responses for critical events',
      'Weekly threshold analysis reports with optimization recommendations',
    ],
  },
  {
    title: 'Ecosystem AI',
    description: 'Leverage Gemini to analyze trends and suggest carbon reduction paths.',
    gradient: 'from-emerald-500/20 via-emerald-500/5 to-transparent',
    details: [
      'Gemini-powered predictive modeling for ecosystem health forecasting',
      'Identify carbon emission hotspots with heatmap visualizations',
      'Receive actionable recommendations for reforestation and conservation',
      'Simulate what-if scenarios to evaluate environmental interventions',
      'Natural language queries to explore your environmental data intuitively',
    ],
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 80, scale: 0.95 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: i * 0.2,
      duration: 0.8,
      ease: [0.25, 0.1, 0.25, 1],
    },
  }),
};

const detailItemVariants = {
  hidden: { opacity: 0 },
  visible: (i: number) => ({
    opacity: 1,
    transition: {
      delay: i * 0.06,
      duration: 0.35,
      ease: 'easeOut',
    },
  }),
};

const FeaturesSection: React.FC = () => {
  const [expandedIndex, setExpandedIndex] = React.useState<number | null>(null);
  const { ref, y } = useParallax({ offset: [80, -80] });

  const handleKeyDown = (index: number) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setExpandedIndex(expandedIndex === index ? null : index);
    }
  };

  return (
    <section
      id="about"
      ref={ref as React.RefObject<HTMLDivElement | null>}
      className="relative z-10 py-24 scroll-mt-24"
    >
      <motion.div style={{ y }} className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16 mb-16 text-center">
        <motion.h2
          className="text-4xl md:text-5xl font-normal text-white mb-4"
          style={{ fontFamily: '"Instrument Serif", serif' }}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1] }}
        >
          What We Offer
        </motion.h2>
        <motion.p
          className="text-gray-300 max-w-xl mx-auto text-sm md:text-base leading-relaxed"
          style={{ fontFamily: 'Inter, sans-serif' }}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          Three powerful pillars to monitor, alert, and act on environmental data.
        </motion.p>
      </motion.div>

      <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-16">
        <div className="flex flex-col gap-6">
          {features.map((feature, index) => {
            const isExpanded = expandedIndex === index;
            const { ref: cardRef, y: cardY, opacity: cardOpacity, scale: cardScale } = useScrollReveal(0.1);

            return (
              <motion.div
                key={feature.title}
                ref={cardRef as React.RefObject<HTMLDivElement | null>}
                style={{ y: cardY, opacity: cardOpacity, scale: cardScale }}
                custom={index}
                variants={cardVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-50px' }}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                className="group relative overflow-hidden rounded-xl transition-all duration-500 cursor-pointer"
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
                onKeyDown={handleKeyDown(index)}
                whileHover={{ scale: 1.01 }}
                transition={{ duration: 0.3 }}
              >
                <div className="absolute inset-0 bg-black/70" />
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-60 group-hover:opacity-100 transition-opacity duration-500`}
                />
                <div className="absolute inset-0 liquid-glass" />
                <motion.div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                  style={{
                    background:
                      'linear-gradient(135deg, transparent 40%, rgba(255,255,255,0.03) 50%, transparent 60%)',
                  }}
                />

                <div className="relative px-6 py-5">
                  <div className="flex items-center justify-between gap-4">
                    <h3
                      className="text-xl md:text-2xl text-white"
                      style={{ fontFamily: '"Instrument Serif", serif' }}
                    >
                      {feature.title}
                    </h3>
                    <motion.span
                      className="text-sm flex-shrink-0 text-gray-400"
                      style={{ fontFamily: 'Inter, sans-serif' }}
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={{ duration: 0.4, ease: 'easeInOut' }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </motion.span>
                  </div>
                  <p
                    className="text-sm md:text-base mt-1.5 leading-relaxed text-gray-200"
                    style={{ fontFamily: 'Inter, sans-serif' }}
                  >
                    {feature.description}
                  </p>
                </div>

                <motion.div
                  className="grid"
                  initial={false}
                  animate={{
                    gridTemplateRows: isExpanded ? '1fr' : '0fr',
                    opacity: isExpanded ? 1 : 0,
                  }}
                  transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
                >
                  <div className="overflow-hidden">
                    <div className="px-6 pb-6 pt-0">
                      <ul className="space-y-2.5">
                        {feature.details.map((detail, i) => (
                          <motion.li
                            key={i}
                            className="flex items-start gap-3"
                            custom={i}
                            variants={detailItemVariants}
                            initial="hidden"
                            animate={isExpanded ? 'visible' : 'hidden'}
                          >
                            <span className="text-gray-400 mt-0.5 flex-shrink-0">—</span>
                            <span
                              className="text-sm leading-relaxed text-gray-200"
                              style={{ fontFamily: 'Inter, sans-serif' }}
                            >
                              {detail}
                            </span>
                          </motion.li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
