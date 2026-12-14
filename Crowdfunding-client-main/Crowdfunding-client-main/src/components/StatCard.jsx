import { motion } from "framer-motion";

const StatCard = ({ label, value, index = 0 }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
    className="ticket p-5 text-paper">
    <p className="font-mono text-xs text-gold/70">{label}</p>
    <p className="mt-2 font-display text-3xl font-semibold">{value}</p>
  </motion.div>
);

export default StatCard;
