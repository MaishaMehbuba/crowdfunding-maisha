import { useContext, useState } from "react";
import toast from "react-hot-toast";
import { FiCopy } from "react-icons/fi";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";

const Profile = () => {
  const { user, refreshUser } = useContext(AuthContext);
  const [form, setForm] = useState({ name: user?.name || "", photoURL: user?.photoURL || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resending, setResending] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onResendVerification = async () => {
    setResending(true);
    try {
      await axiosSecure.post("/auth/resend-verification", { email: user.email });
      toast.success("Verification email sent — check your inbox.");
    } catch {
      toast.error("Could not send verification email right now.");
    } finally {
      setResending(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) return setError("Name cannot be empty.");
    setBusy(true);
    try {
      await axiosSecure.patch("/users/me", form);
      await refreshUser();
      toast.success("Profile updated");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not update profile.");
    } finally {
      setBusy(false);
    }
  };

  const referralLink = `${window.location.origin}/register?ref=${user?.referralCode || ""}`;

  const copyReferral = () => {
    navigator.clipboard.writeText(referralLink);
    toast.success("Referral link copied");
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="mt-1 text-sm text-muted">Update how you appear across the platform.</p>
      </div>

      <form onSubmit={onSubmit} className="surface space-y-4 rounded-xl p-6">
        <div className="flex items-center gap-4">
          <img src={form.photoURL || "https://api.dicebear.com/7.x/thumbs/svg?seed=" + user?.email} alt="" className="h-16 w-16 rounded-full border border-gold/40 object-cover" />
          <div>
            <p className="font-medium">{user?.email}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs uppercase tracking-wide text-gold-dark">{user?.role}</span>
              {!user?.isVerified && (
                <button onClick={onResendVerification} disabled={resending}
                  className="rounded-full bg-coral/15 px-2 py-0.5 text-[11px] text-coral hover:bg-coral/25 disabled:opacity-60">
                  {resending ? "Sending…" : "Email not verified — resend"}
                </button>
              )}
              {user?.role === "Creator" && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] text-gold-dark">{user?.plan || "Free"} plan</span>}
            </div>
          </div>
        </div>

        {error && <p className="rounded-md bg-coral/10 px-3 py-2 text-sm text-coral">{error}</p>}

        <div>
          <label className="mb-1 block text-sm text-muted" htmlFor="profile-name">Full name</label>
          <input id="profile-name" name="name" value={form.name} onChange={onChange} required className="input-field" />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted" htmlFor="profile-photo">Profile picture URL</label>
          <input id="profile-photo" name="photoURL" value={form.photoURL} onChange={onChange} className="input-field" />
        </div>
        <div>
          <label className="mb-1 block text-sm text-muted">Available credits</label>
          <input disabled value={`${user?.credits} credits`} className="input-field opacity-70" />
        </div>

        <button disabled={busy} className="w-full rounded-full bg-forest py-2.5 font-semibold text-paper transition hover:bg-forest-light disabled:opacity-60">
          {busy ? "Saving…" : "Save changes"}
        </button>
      </form>

      <div className="surface rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold">Invite friends, earn credits</h2>
        <p className="mt-1 text-sm text-muted">Share your link — you get 20 credits and they get 10 bonus credits when they register.</p>
        <div className="mt-4 flex items-center gap-2">
          <input readOnly value={referralLink} className="input-field flex-1 text-xs" />
          <button onClick={copyReferral} className="flex items-center gap-1.5 rounded-lg bg-forest px-3 py-2.5 text-sm text-paper"><FiCopy size={14} /> Copy</button>
        </div>
      </div>
    </div>
  );
};

export default Profile;
