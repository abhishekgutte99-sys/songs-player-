import React from 'react';
import { motion } from 'motion/react';
import { BrandLogo } from './BrandLogo';

const WAVE_DELAYS = [0, 0.14, 0.28, 0.18, 0.08, 0.34, 0.22];
const WAVE_HEIGHTS = [18, 32, 44, 28, 40, 22, 16];

export const LoadingSplash: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#09080D] px-6"
      role="status"
      aria-label="Loading VYBE"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(124, 58, 237, 0.22), rgba(59, 130, 246, 0.06) 45%, transparent 72%)',
        }}
      />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative flex flex-col items-center gap-6"
      >
        <BrandLogo size="lg" />
        <p className="text-sm text-[#9893AC] tracking-wide">Feel Every Beat. Live Every Moment.</p>
        <div className="flex items-end gap-1.5 h-12 mt-1" aria-hidden="true">
          {WAVE_HEIGHTS.map((height, idx) => (
            <span
              key={idx}
              className="w-1.5 rounded-full bg-gradient-to-t from-violet-600 via-purple-400 to-blue-400 animate-soundwave"
              style={{
                height: `${height}px`,
                animationDelay: `${WAVE_DELAYS[idx]}s`,
              }}
            />
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};
