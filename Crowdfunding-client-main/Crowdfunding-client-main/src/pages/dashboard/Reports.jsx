import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";

const Reports = () => {
  const [reports, setReports] = useState([]);
  const load = async () => {
    try {
      const { data } = await axiosSecure.get("/admin/reports");
      setReports(data);
    } catch {
      toast.error("Could not load reports.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const onSuspend = async (id) => {
    try { await axiosSecure.patch(`/admin/reports/${id}/suspend`); toast.success("Campaign suspended"); load(); }
    catch { toast.error("Could not suspend campaign"); }
  };
  const onDelete = async (id, campaignId) => {
    if (!confirm("Delete the reported campaign?")) return;
    try { await axiosSecure.delete(`/admin/campaigns/${campaignId}`); toast.success("Campaign deleted"); load(); }
    catch { toast.error("Could not delete campaign"); }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Reports</h1>
      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Reporter</th>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{r.reporter_name}</td>
                <td className="px-4 py-3">{r.campaign_title}</td>
                <td className="px-4 py-3">{r.reason}</td>
                <td className="px-4 py-3">{new Date(r.date).toLocaleDateString()}</td>
                <td className="px-4 py-3 space-x-2">
                  <button onClick={() => onSuspend(r._id)} className="rounded-full bg-gold/20 px-3 py-1 text-xs text-gold-dark">Suspend</button>
                  <button onClick={() => onDelete(r._id, r.campaign_id)} className="rounded-full bg-coral/20 px-3 py-1 text-xs text-coral">Delete</button>
                </td>
              </tr>
            ))}
            {reports.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">No reports filed.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Reports;
