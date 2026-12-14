import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLibrary } from '../../context/LibraryContext';

export const Toast: React.FC = () => {
  const { toastMessage } = useLibrary();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="fixed bottom-28 md:bottom-24 left-1/2 -translate-x-1/2 z-[75] px-4 py-2.5 rounded-xl bg-[#1D1830] border border-violet-500/30 text-sm text-white shadow-xl whitespace-nowrap"
        >
          {toastMessage}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
