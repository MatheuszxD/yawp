'use client';

import { motion } from 'framer-motion';

/** Runs on every navigation inside the app: the new page settles in from slightly below. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.32, ease: [0.2, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}
