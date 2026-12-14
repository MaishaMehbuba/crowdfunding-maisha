import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import axiosSecure from "../api/axios";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await axiosSecure.post("/auth/forgot-password", { email });
      setSent(true);
    } catch {
      setError("Something went wrong — please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center surface-muted px-5 py-16">
      <motion.form onSubmit={onSubmit} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="ticket w-full max-w-md p-8 text-paper">
        <h1 className="font-display text-3xl font-semibold">Reset your password</h1>
        <p className="mt-1 text-sm text-paper/60">We'll email you a link to set a new password.</p>

        {sent ? (
          <p className="mt-6 rounded-md bg-sage/15 px-3 py-3 text-sm text-sage">
            If an account exists for {email}, a reset link is on its way. Check your inbox (and spam folder).
          </p>
        ) : (
          <>
            {error && <p className="mt-4 rounded-md bg-coral/20 px-3 py-2 text-sm text-coral">{error}</p>}
            <div className="mt-6">
              <label className="mb-1 block text-xs text-paper/60" htmlFor="fp-email">Email</label>
              <input id="fp-email" required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
            </div>
            <button disabled={busy} className="mt-6 w-full rounded-full bg-gold py-3 font-semibold text-forest transition hover:bg-gold-light disabled:opacity-60">
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </>
        )}

        <p className="mt-6 text-center text-sm text-paper/60">
          Remembered it? <Link to="/login" className="text-gold underline">Back to login</Link>
        </p>
      </motion.form>
    </div>
  );
};

export default ForgotPassword;
