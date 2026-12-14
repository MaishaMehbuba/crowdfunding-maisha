import { useContext, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";

const passwordOk = (pw) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(pw);

const Register = () => {
  const { register, googleLogin } = useContext(AuthContext);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const referralCode = params.get("ref") || "";
  const [form, setForm] = useState({ name: "", email: "", photoURL: "", password: "", role: "Supporter" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Enter a valid email address.");
    if (!passwordOk(form.password)) return setError("Password needs 6+ characters, an uppercase, a lowercase, and a number.");
    setBusy(true);
    try {
      await register({ ...form, referralCode });
      toast.success(`Welcome! You received ${form.role === "Creator" ? 20 : 50}${referralCode ? " + 10 referral" : ""} starting credits. Check your email to verify your address.`);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async () => {
    setError("");
    try {
      await googleLogin(form.role);
      navigate("/dashboard");
    } catch {
      setError("Google sign-in failed. Please try again.");
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center surface-muted px-5 py-16">
      <motion.form initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} onSubmit={onSubmit}
        className="ticket w-full max-w-md p-8 text-paper">
        <h1 className="font-display text-3xl font-semibold">Create your account</h1>
        <p className="mt-1 text-sm text-paper/60">Supporters start with 50 credits, Creators with 20.</p>

        {error && <p className="mt-4 rounded-md bg-coral/20 px-3 py-2 text-sm text-coral">{error}</p>}
        {referralCode && <p className="mt-4 rounded-md bg-sage/15 px-3 py-2 text-sm text-sage">Referral code <span className="font-mono">{referralCode}</span> applied — you'll both get bonus credits.</p>}

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="reg-name">Full name</label>
            <input id="reg-name" required name="name" placeholder="Full name" value={form.name} onChange={onChange}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="reg-email">Email</label>
            <input id="reg-email" required type="email" name="email" placeholder="Email" value={form.email} onChange={onChange}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="reg-photo">Profile picture URL (optional)</label>
            <input id="reg-photo" name="photoURL" placeholder="https://…" value={form.photoURL} onChange={onChange}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="reg-password">Password</label>
            <input id="reg-password" required type="password" name="password" placeholder="Password" value={form.password} onChange={onChange}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
            <p className="mt-1 text-[11px] text-paper/40">6+ characters, with an uppercase, lowercase, and a number.</p>
          </div>
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="reg-role">Register as</label>
            <select id="reg-role" name="role" value={form.role} onChange={onChange}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper focus-ring">
              <option value="Supporter">Supporter</option>
              <option value="Creator">Creator</option>
            </select>
          </div>
        </div>

        <button disabled={busy} className="mt-6 w-full rounded-full bg-gold py-3 font-semibold text-forest transition hover:bg-gold-light disabled:opacity-60">
          {busy ? "Creating account…" : "Register"}
        </button>

        <button type="button" onClick={onGoogle}
          className="mt-3 w-full rounded-full border border-paper/25 py-3 text-sm text-paper transition hover:border-gold hover:text-gold">
          Continue with Google
        </button>

        <p className="mt-6 text-center text-sm text-paper/60">
          Already have an account? <Link to="/login" className="text-gold underline">Login</Link>
        </p>
      </motion.form>
    </div>
  );
};

export default Register;
