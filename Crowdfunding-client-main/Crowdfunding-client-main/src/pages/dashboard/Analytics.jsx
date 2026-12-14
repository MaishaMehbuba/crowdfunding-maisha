import { useEffect, useState } from "react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import axiosSecure from "../../api/axios";

const COLORS = ["#C99A43", "#0E2B22", "#4F7A5B", "#C1502E", "#E3C179", "#1B4A38"];

const ChartCard = ({ title, children }) => (
  <div className="surface rounded-xl p-5">
    <h3 className="font-display text-lg font-semibold">{title}</h3>
    <div className="mt-4 h-64">{children}</div>
  </div>
);

const Analytics = () => {
  const [data, setData] = useState(null);
  const [auditLog, setAuditLog] = useState([]);

  useEffect(() => {
    axiosSecure.get("/admin/analytics").then((r) => setData(r.data));
    axiosSecure.get("/admin/audit-log").then((r) => setAuditLog(r.data)).catch(() => setAuditLog([]));
  }, []);

  if (!data) return <p className="text-muted">Loading analytics…</p>;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Analytics</h1>
      <p className="mt-1 text-sm text-muted">Live platform data, aggregated straight from the database.</p>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard title="Users by Role">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data.usersByRole} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {data.usersByRole.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Campaigns by Status">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.campaignsByStatus}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#C99A43" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top Categories by Credits Raised">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.topCategories} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={90} />
              <Tooltip />
              <Bar dataKey="raised" fill="#4F7A5B" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Signups (last 6 months)">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.monthlySignups}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="signups" stroke="#C1502E" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {auditLog.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-4 font-display text-xl font-semibold">Recent Admin Activity</h2>
          <div className="overflow-x-auto rounded-xl surface">
            <table className="w-full text-left text-sm">
              <thead className="bg-forest text-paper">
                <tr>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Details</th>
                  <th className="px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {auditLog.slice(0, 15).map((a) => (
                  <tr key={a._id} className="border-t border-ink/5 dark:border-paper/10">
                    <td className="px-4 py-3">{a.actor_email}</td>
                    <td className="px-4 py-3 font-mono text-xs">{a.action}</td>
                    <td className="px-4 py-3 text-muted">{a.details}</td>
                    <td className="px-4 py-3 text-muted">{new Date(a.time).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
