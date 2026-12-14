import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import axiosSecure from "../api/axios";

const passwordOk = (pw) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(pw);

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!passwordOk(password)) return setError("Password needs 6+ characters, an uppercase, a lowercase, and a number.");
    if (password !== confirm) return setError("Passwords don't match.");
    setBusy(true);
    try {
      await axiosSecure.post(`/auth/reset-password/${token}`, { password });
      toast.success("Password updated — please log in.");
      navigate("/login");
    } catch (err) {
      setError(err?.response?.data?.message || "This reset link is invalid or expired.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center surface-muted px-5 py-16">
      <motion.form onSubmit={onSubmit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="ticket w-full max-w-md p-8 text-paper">
        <h1 className="font-display text-3xl font-semibold">Set a new password</h1>

        {error && <p className="mt-4 rounded-md bg-coral/20 px-3 py-2 text-sm text-coral">{error}</p>}

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="rp-password">New password</label>
            <input id="rp-password" required type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper focus-ring" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="rp-confirm">Confirm password</label>
            <input id="rp-confirm" required type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper focus-ring" />
          </div>
        </div>

        <button disabled={busy} className="mt-6 w-full rounded-full bg-gold py-3 font-semibold text-forest transition hover:bg-gold-light disabled:opacity-60">
          {busy ? "Updating…" : "Update password"}
        </button>

        <p className="mt-6 text-center text-sm text-paper/60">
          <Link to="/login" className="text-gold underline">Back to login</Link>
        </p>
      </motion.form>
    </div>
  );
};

export default ResetPassword;
