import { useCallback, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import StatusBadge from "../../components/StatusBadge";

const MyCampaigns = () => {
  const { user } = useContext(AuthContext);
  const [campaigns, setCampaigns] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    if (!user?.email) return;
    try {
      const { data } = await axiosSecure.get(`/campaigns/mine?email=${encodeURIComponent(user.email)}`);
      setCampaigns(data);
    } catch {
      toast.error("Could not load your campaigns.");
    }
  }, [user?.email]);

  // Effects must return nothing (or a cleanup function), never the Promise
  // returned by an async request.
  useEffect(() => {
    void load();
  }, [load]);

  const onDelete = async (id) => {
    if (!confirm("Delete this campaign? Approved supporters will be refunded.")) return;
    try {
      await axiosSecure.delete(`/campaigns/${id}`);
      toast.success("Campaign deleted, supporters refunded");
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  const onUpdate = async (e) => {
    e.preventDefault();
    try {
      await axiosSecure.patch(`/campaigns/${editing._id}`, {
        campaign_title: editing.campaign_title,
        campaign_story: editing.campaign_story,
        reward_info: editing.reward_info,
      });
      toast.success("Campaign updated");
      setEditing(null);
      load();
    } catch {
      toast.error("Update failed");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">My Campaigns</h1>
      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Goal</th>
              <th className="px-4 py-3">Raised</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((c) => (
              <tr key={c._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{c.campaign_title}</td>
                <td className="px-4 py-3 font-mono">{c.funding_goal}</td>
                <td className="px-4 py-3 font-mono">{c.amount_raised || 0}</td>
                <td className="px-4 py-3">{new Date(c.deadline).toLocaleDateString()}</td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-4 py-3 space-x-2">
                  <button onClick={() => setEditing(c)} className="text-forest underline">Update</button>
                  <button onClick={() => onDelete(c._id)} className="text-coral underline">Delete</button>
                </td>
              </tr>
            ))}
            {campaigns.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">You haven't launched a campaign yet.</td></tr>}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-5" onClick={() => setEditing(null)}>
          <form onSubmit={onUpdate} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-xl bg-white dark:bg-forest-light p-6 text-ink dark:text-paper">
            <h3 className="font-display text-lg font-semibold">Update Campaign</h3>
            <input value={editing.campaign_title} onChange={(e) => setEditing({ ...editing, campaign_title: e.target.value })}
              className="input-field" />
            <textarea value={editing.campaign_story} onChange={(e) => setEditing({ ...editing, campaign_story: e.target.value })}
              rows={4} className="input-field" />
            <textarea value={editing.reward_info} onChange={(e) => setEditing({ ...editing, reward_info: e.target.value })}
              rows={2} className="input-field" />
            <div className="flex gap-3">
              <button type="submit" className="flex-1 rounded-full bg-forest py-2 text-paper">Save</button>
              <button type="button" onClick={() => setEditing(null)} className="flex-1 rounded-full border border-ink/20 py-2">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default MyCampaigns;
