import { useContext, useEffect, useState } from "react";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import StatusBadge from "../../components/StatusBadge";

const PAGE_SIZE = 6;

const MyContributions = () => {
  const { user } = useContext(AuthContext);
  const [contributions, setContributions] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    axiosSecure.get(`/contributions?email=${user.email}&page=${page}&limit=${PAGE_SIZE}`)
      .then((r) => { setContributions(r.data.items || r.data); setTotal(r.data.total ?? r.data.length); });
  }, [user.email, page]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="text-2xl font-semibold">My Contributions</h1>
      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Creator</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {contributions.map((c) => (
              <tr key={c._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="px-4 py-3">{c.campaign_title}</td>
                <td className="px-4 py-3 font-mono">{c.Contribution_amount}</td>
                <td className="px-4 py-3">{c.creator_name}</td>
                <td className="px-4 py-3">{new Date(c.current_date).toLocaleDateString()}</td>
                <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
              </tr>
            ))}
            {contributions.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">No contributions yet — go explore campaigns!</td></tr>}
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

export default MyContributions;
