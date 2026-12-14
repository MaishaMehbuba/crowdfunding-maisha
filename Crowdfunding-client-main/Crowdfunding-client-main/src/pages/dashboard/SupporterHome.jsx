import { useContext, useEffect, useState } from "react";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";

const SupporterHome = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({ total: 0, pending: 0, contributed: 0 });
  const [approved, setApproved] = useState([]);

  useEffect(() => {
    axiosSecure.get(`/contributions/stats?email=${user.email}`).then((r) => setStats(r.data));
    axiosSecure.get(`/contributions?email=${user.email}&status=approved`).then((r) => setApproved(r.data));
  }, [user.email]);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Welcome back, {user.name.split(" ")[0]}</h1>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard label="Total Contributions" value={stats.total} index={0} />
        <StatCard label="Pending Contributions" value={stats.pending} index={1} />
        <StatCard label="Amount Contributed" value={`${stats.contributed} credits`} index={2} />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Approved Contributions</h2>
      <div className="mt-4 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Creator</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {approved.map((c) => (
              <tr key={c._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{c.campaign_title}</td>
                <td className="px-4 py-3 font-mono">{c.Contribution_amount}</td>
                <td className="px-4 py-3">{c.creator_name}</td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
              </tr>
            ))}
            {approved.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">No approved contributions yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SupporterHome;
