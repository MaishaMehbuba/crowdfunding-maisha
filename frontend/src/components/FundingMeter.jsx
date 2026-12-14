import { motion } from "framer-motion";

// Signature component: ledger-style funding meter (ticket ends)
const FundingMeter = ({ raised = 0, goal = 1, compact = false }) => {
  const pct = Math.min(100, Math.round((raised / Math.max(goal, 1)) * 100));
  return (
    <div className={compact ? "" : "ticket px-4 py-3"}>
      <div className="mb-2 flex items-baseline justify-between font-mono text-xs text-gold">
        <span>{raised.toLocaleString()} raised</span>
        <span className="text-paper/60">{pct}% of {goal.toLocaleString()}</span>
      </div>
      <div className="meter-track">
        <motion.div
          className="meter-fill"
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
    </div>
  );
};

export default FundingMeter;
