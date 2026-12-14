import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";
import StatCard from "../../components/StatCard";

const AdminHome = () => {
  const [stats, setStats] = useState({ supporters: 0, creators: 0, totalCredits: 0, totalPayments: 0 });
  const [pendingCampaigns, setPendingCampaigns] = useState([]);

  const load = () => {
    axiosSecure.get("/admin/stats").then((r) => setStats(r.data));
    axiosSecure.get("/campaigns/pending").then((r) => setPendingCampaigns(r.data));
  };
  useEffect(load, []);

  const act = async (id, action) => {
    try {
      await axiosSecure.patch(`/campaigns/${id}/${action}`);
      toast.success(`Campaign ${action}d`);
      load();
    } catch {
      toast.error("Action failed");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Platform Overview</h1>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Supporters" value={stats.supporters} index={0} />
        <StatCard label="Total Creators" value={stats.creators} index={1} />
        <StatCard label="Total Available Credits" value={stats.totalCredits} index={2} />
        <StatCard label="Total Payments Processed" value={stats.totalPayments} index={3} />
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">Campaign Approvals</h2>
      <div className="mt-4 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Creator</th>
              <th className="px-4 py-3">Goal</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {pendingCampaigns.map((c) => (
              <tr key={c._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{c.campaign_title}</td>
                <td className="px-4 py-3">{c.creator_name}</td>
                <td className="px-4 py-3 font-mono">{c.funding_goal}</td>
                <td className="px-4 py-3 space-x-2">
                  <button onClick={() => act(c._id, "approve")} className="rounded-full bg-sage/20 px-3 py-1 text-xs text-sage">Approve</button>
                  <button onClick={() => act(c._id, "reject")} className="rounded-full bg-coral/20 px-3 py-1 text-xs text-coral">Reject</button>
                </td>
              </tr>
            ))}
            {pendingCampaigns.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-muted">No campaigns awaiting review.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminHome;
