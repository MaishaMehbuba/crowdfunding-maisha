import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";

const PAGE_SIZE = 8;

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      const { data } = await axiosSecure.get("/admin/users");
      setUsers(data);
    } catch {
      toast.error("Could not load users.");
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
      const matchesRole = roleFilter === "All" || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const onRemove = async (id) => {
    if (!confirm("Remove this user?")) return;
    try { await axiosSecure.delete(`/admin/users/${id}`); toast.success("User removed"); load(); }
    catch { toast.error("Could not remove user"); }
  };

  const onRoleChange = async (id, role) => {
    try { await axiosSecure.patch(`/admin/users/${id}/role`, { role }); toast.success("Role updated"); load(); }
    catch { toast.error("Could not update role"); }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Manage Users</h1>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by name or email…" className="input-field sm:max-w-xs" />
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="input-field sm:max-w-[160px]">
          {["All", "Admin", "Creator", "Supporter"].map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl surface">
        <table className="w-full text-left text-sm">
          <thead className="bg-forest text-paper">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Credits</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((u) => (
              <tr key={u._id} className="border-t border-ink/5 dark:border-paper/10">
                <td className="flex items-center gap-2 px-4 py-3">
                  <img src={u.photoURL || "https://api.dicebear.com/7.x/thumbs/svg?seed=" + u.email} className="h-7 w-7 rounded-full object-cover" alt="" />
                  {u.name}
                </td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3 font-mono">{u.credits}</td>
                <td className="px-4 py-3">
                  <select value={u.role} onChange={(e) => onRoleChange(u._id, e.target.value)} className="rounded-md border border-ink/15 dark:border-paper/20 bg-transparent px-2 py-1">
                    {["Admin", "Creator", "Supporter"].map((r) => <option key={r} className="text-ink">{r}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => onRemove(u._id)} className="text-coral underline">Remove</button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-muted">No users match your filters.</td></tr>}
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

export default ManageUsers;
