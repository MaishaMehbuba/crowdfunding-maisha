import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";

const DEMO_ACCOUNTS = {
  Supporter: { email: "demo.supporter@founded.app", password: "Demo@1234" },
  Creator: { email: "demo.creator@founded.app", password: "Demo@1234" },
  Admin: { email: "demo.admin@founded.app", password: "Demo@1234" },
};

const Login = () => {
  const { login, googleLogin } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const doLogin = async (loginEmail, loginPassword) => {
    setError("");
    setBusy(true);
    try {
      await login(loginEmail, loginPassword);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || "Incorrect email or password.");
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e) => { e.preventDefault(); doLogin(email, password); };

  const onDemo = (role) => {
    const acc = DEMO_ACCOUNTS[role];
    setEmail(acc.email);
    setPassword(acc.password);
    doLogin(acc.email, acc.password);
    toast(`Demo credentials must exist in your database first — see README.`, { icon: "ℹ️", duration: 5000 });
  };

  const onGoogle = async () => {
    setError("");
    try {
      await googleLogin();
      navigate(from, { replace: true });
    } catch {
      setError("Google sign-in failed. Please try again.");
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center surface-muted px-5 py-16">
      <motion.form initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} onSubmit={onSubmit}
        className="ticket w-full max-w-md p-8 text-paper">
        <h1 className="font-display text-3xl font-semibold">Welcome back</h1>
        <p className="mt-1 text-sm text-paper/60">Log in to track your campaigns and contributions.</p>

        {error && <p className="mt-4 rounded-md bg-coral/20 px-3 py-2 text-sm text-coral">{error}</p>}

        <div className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs text-paper/60" htmlFor="login-email">Email</label>
            <input id="login-email" required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs text-paper/60" htmlFor="login-password">Password</label>
              <Link to="/forgot-password" className="text-xs text-gold hover:underline">Forgot password?</Link>
            </div>
            <input id="login-password" required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-paper/20 bg-forest-light px-4 py-2.5 text-paper placeholder:text-paper/40 focus-ring" />
          </div>
        </div>

        <button disabled={busy} className="mt-6 w-full rounded-full bg-gold py-3 font-semibold text-forest transition hover:bg-gold-light disabled:opacity-60">
          {busy ? "Signing in…" : "Login"}
        </button>

        <button type="button" onClick={onGoogle}
          className="mt-3 w-full rounded-full border border-paper/25 py-3 text-sm text-paper transition hover:border-gold hover:text-gold">
          Continue with Google
        </button>

        <div className="mt-6 border-t border-paper/15 pt-4">
          <p className="mb-2 text-center text-xs text-paper/50">Quick demo access</p>
          <div className="flex justify-center gap-2">
            {Object.keys(DEMO_ACCOUNTS).map((role) => (
              <button key={role} type="button" onClick={() => onDemo(role)} disabled={busy}
                className="rounded-full border border-gold/30 px-3 py-1.5 text-xs text-gold transition hover:bg-gold/10 disabled:opacity-50">
                {role}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-paper/60">
          New here? <Link to="/register" className="text-gold underline">Create an account</Link>
        </p>
      </motion.form>
    </div>
  );
};

export default Login;
