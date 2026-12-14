import { useContext, useEffect, useState } from "react";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";

// Shared by Supporter (credit purchases) and Creator (withdrawals), controlled by `endpoint`
const PaymentHistory = ({ endpoint, columns }) => {
  const { user } = useContext(AuthContext);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    axiosSecure.get(`${endpoint}?email=${user.email}`).then((r) => setRows(r.data));
  }, [endpoint, user.email]);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Payment History</h1>
      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>{columns.map((c) => <th key={c.key} className="px-4 py-3">{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r._id} className="border-t border-ink/5 dark:border-paper/10">
                {columns.map((c) => <td key={c.key} className="px-4 py-3">{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={columns.length} className="px-4 py-6 text-center text-muted">No payments yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PaymentHistory;
