import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import StatCard from "../../components/StatCard";

const CreatorHome = () => {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({ total: 0, active: 0, raised: 0 });
  const [pending, setPending] = useState([]);
  const [viewing, setViewing] = useState(null);

  const load = () => {
    axiosSecure.get(`/campaigns/stats?email=${user.email}`).then((r) => setStats(r.data));
    axiosSecure.get(`/contributions/pending?email=${user.email}`).then((r) => setPending(r.data));
  };

  useEffect(load, [user.email]);

  const act = async (id, action) => {
    try {
      await axiosSecure.patch(`/contributions/${id}/${action}`);
      toast.success(`Contribution ${action}d`);
      load();
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Welcome back, {user.name.split(" ")[0]}</h1>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <StatCard label="Total Campaigns" value={stats.total} index={0} />
        <StatCard label="Active Campaigns" value={stats.active} index={1} />
        <StatCard label="Total Raised" value={`${stats.raised} credits`} index={2} />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Contributions To Review</h2>
      <div className="mt-4 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Supporter</th>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Detail</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {pending.map((c) => (
              <tr key={c._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{c.Supporter_name}</td>
                <td className="px-4 py-3">{c.campaign_title}</td>
                <td className="px-4 py-3 font-mono">{c.Contribution_amount}</td>
                <td className="px-4 py-3">
                  <button onClick={() => setViewing(c)} className="text-forest underline">View</button>
                </td>
                <td className="px-4 py-3 space-x-2">
                  <button onClick={() => act(c._id, "approve")} className="rounded-full bg-sage/20 px-3 py-1 text-xs text-sage">Approve</button>
                  <button onClick={() => act(c._id, "reject")} className="rounded-full bg-coral/20 px-3 py-1 text-xs text-coral">Reject</button>
                </td>
              </tr>
            ))}
            {pending.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">Nothing pending review.</td></tr>}
          </tbody>
        </table>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-5" onClick={() => setViewing(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl bg-white dark:bg-forest-light p-6 text-ink dark:text-paper">
            <h3 className="font-display text-lg font-semibold">{viewing.campaign_title}</h3>
            <p className="mt-2 text-sm text-muted">From {viewing.Supporter_name} ({viewing.Supporter_email})</p>
            <p className="mt-4 font-mono text-2xl">{viewing.Contribution_amount} credits</p>
            <button onClick={() => setViewing(null)} className="mt-6 w-full rounded-full bg-forest py-2 text-paper">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatorHome;
