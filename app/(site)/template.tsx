"use client";

import { motion } from "motion/react";
import { EASE_OUT } from "@/components/motion/motion";

/** Re-mounts on every navigation: a soft fade-in between pages. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE_OUT }}>
      {children}
    </motion.div>
  );
}
