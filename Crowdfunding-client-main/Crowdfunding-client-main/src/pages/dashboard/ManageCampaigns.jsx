import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";
import StatusBadge from "../../components/StatusBadge";

const PAGE_SIZE = 8;

const ManageCampaigns = () => {
  const [campaigns, setCampaigns] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      const { data } = await axiosSecure.get("/admin/campaigns");
      setCampaigns(data);
    } catch {
      toast.error("Could not load campaigns.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => campaigns.filter((c) => {
    const matchesSearch = !search || c.campaign_title.toLowerCase().includes(search.toLowerCase()) || c.creator_name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  }), [campaigns, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const onDelete = async (id) => {
    if (!confirm("Delete this campaign permanently?")) return;
    try { await axiosSecure.delete(`/admin/campaigns/${id}`); toast.success("Campaign deleted"); load(); }
    catch { toast.error("Delete failed"); }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Manage Campaigns</h1>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by title or creator…" className="input-field sm:max-w-xs" />
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-field sm:max-w-[160px]">
          {["All", "pending", "approved", "rejected", "suspended"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Creator</th>
              <th className="px-4 py-3">Goal</th>
              <th className="px-4 py-3">Raised</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{c.campaign_title}</td>
                <td className="px-4 py-3">{c.creator_name}</td>
                <td className="px-4 py-3 font-mono">{c.funding_goal}</td>
                <td className="px-4 py-3 font-mono">{c.amount_raised || 0}</td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                <td className="px-4 py-3"><button onClick={() => onDelete(c._id)} className="text-coral underline">Delete</button></td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-muted">No campaigns match your filters.</td></tr>}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <div className="mt-5 flex justify-center gap-2">
          {Array.from({ length: pageCount }).map((_, i) => (
            <button key={i} onClick={() => setPage(i + 1)}
              className={`h-9 w-9 rounded-full text-sm ${page === i + 1 ? "bg-forest text-paper" : "border border-ink/15 dark:border-paper/15"}`}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageCampaigns;
