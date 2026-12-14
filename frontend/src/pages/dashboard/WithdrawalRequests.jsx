import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";

const WithdrawalRequests = () => {
  const [rows, setRows] = useState([]);
  const load = async () => {
    try {
      const { data } = await axiosSecure.get("/admin/withdrawals/pending");
      setRows(data);
    } catch {
      toast.error("Could not load withdrawal requests.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const onSuccess = async (id) => {
    try { await axiosSecure.patch(`/admin/withdrawals/${id}/approve`); toast.success("Payment marked successful"); load(); }
    catch { toast.error("Could not process withdrawal"); }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Withdrawal Requests</h1>
      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Creator</th>
              <th className="px-4 py-3">Credits</th>
              <th className="px-4 py-3">Amount ($)</th>
              <th className="px-4 py-3">System</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{w.creator_name}</td>
                <td className="px-4 py-3 font-mono">{w.withdrawal_credit}</td>
                <td className="px-4 py-3 font-mono">{w.withdrawal_amount}</td>
                <td className="px-4 py-3">{w.payment_system}</td>
                <td className="px-4 py-3">
                  <button onClick={() => onSuccess(w._id)} className="rounded-full bg-sage/20 px-3 py-1 text-xs text-sage">Payment Success</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">No pending withdrawal requests.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WithdrawalRequests;
