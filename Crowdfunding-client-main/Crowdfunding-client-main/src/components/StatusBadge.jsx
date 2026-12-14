const styles = {
  pending: "bg-gold/20 text-gold-dark",
  approved: "bg-sage/20 text-sage",
  rejected: "bg-coral/20 text-coral",
};

const StatusBadge = ({ status }) => (
  <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${styles[status] || "bg-ink/10 text-ink/60"}`}>
    {status}
  </span>
);

export default StatusBadge;
