import { motion } from "framer-motion";
import { staggerItem } from "@/lib/motion";
import { GlassPanel } from "@/components/ui/GlassPanel";

export default function RestDayCard() {
  return (
    <motion.div variants={staggerItem}>
      <GlassPanel className="rounded-[var(--r-lg)] p-5 text-center">
        <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6 opacity-60">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
          </svg>
          <span className="text-sm font-medium">Rest Day</span>
          <span className="text-xs opacity-60">No workout scheduled</span>
        </div>
      </GlassPanel>
    </motion.div>
  );
}
