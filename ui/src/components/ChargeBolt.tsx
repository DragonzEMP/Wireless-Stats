import { motion } from "framer-motion";
import { Check, Zap } from "lucide-react";

export function ChargeBolt({ full }: { full: boolean }) {
  if (full) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/12 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
        <Check size={12} /> Full
      </span>
    );
  }
  return (
    <motion.span
      className="inline-flex items-center gap-1 rounded-full bg-sky-400/12 px-2 py-0.5 text-[11px] font-medium text-sky-300"
      animate={{ opacity: [0.7, 1, 0.7] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <Zap size={12} /> Charging
    </motion.span>
  );
}
