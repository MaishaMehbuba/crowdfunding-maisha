import { useCallback, useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { FiCheck } from "react-icons/fi";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";

const plans = [
  { id: "Free", label: "Free", price: "$0/mo", fee: "10% platform fee on withdrawals", perks: ["Unlimited campaigns", "Standard support", "10% withdrawal fee"] },
  { id: "Pro", label: "Pro", price: "$15/mo", fee: "5% platform fee on withdrawals", perks: ["Unlimited campaigns", "Priority support", "5% withdrawal fee", "Early access to new features"] },
];

const Billing = () => {
  const { refreshUser } = useContext(AuthContext);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [params] = useSearchParams();

  const load = useCallback(async () => {
    try {
      const { data } = await axiosSecure.get("/billing/status");
      setStatus(data);
    } catch {
      toast.error("Could not load billing information.");
    }
  }, []);

  // Do not pass an async function directly to useEffect: React interprets its
  // returned Promise as a cleanup function and the page crashes on unmount.
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (params.get("upgraded")) {
      toast.success("Upgrade successful — welcome to Pro!");
      void refreshUser();
      void load();
    }
  }, [load, params, refreshUser]);

  const onUpgrade = async () => {
    setBusy(true);
    try {
      const { data } = await axiosSecure.post("/billing/create-subscription-session");
      window.location.href = data.url;
    } catch (err) {
      toast.error(err?.response?.data?.message || "Subscription billing isn't configured yet.");
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async () => {
    if (!confirm("Cancel your Pro subscription at the end of this billing period?")) return;
    setBusy(true);
    try {
      await axiosSecure.post("/billing/cancel");
      toast.success("Subscription will end at the period's close.");
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not cancel subscription.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold">Billing</h1>
      <p className="mt-1 text-sm text-muted">Your plan sets the platform fee taken from each withdrawal.</p>

      {status && !status.stripeConfigured && (
        <p className="mt-4 rounded-md bg-gold/10 px-4 py-3 text-sm text-gold-dark">
          Subscription checkout isn't configured on the server yet (needs <code>STRIPE_PRO_PRICE_ID</code>). You can still see how plans and fees work below.
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {plans.map((p, i) => {
          const isCurrent = status?.plan === p.id;
          return (
            <motion.div key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
              className={`surface rounded-xl p-6 ${isCurrent ? "ring-2 ring-gold" : ""}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-semibold">{p.label}</h3>
                {isCurrent && <span className="rounded-full bg-gold/20 px-3 py-1 text-xs text-gold-dark">Current plan</span>}
              </div>
              <p className="mt-1 font-mono text-2xl">{p.price}</p>
              <ul className="mt-4 space-y-2 text-sm">
                {p.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2"><FiCheck className="mt-0.5 shrink-0 text-sage" size={16} /> {perk}</li>
                ))}
              </ul>
              {p.id === "Pro" && !isCurrent && (
                <button onClick={onUpgrade} disabled={busy} className="mt-6 w-full rounded-full bg-forest py-2.5 font-semibold text-paper disabled:opacity-60">
                  {busy ? "Redirecting…" : "Upgrade to Pro"}
                </button>
              )}
              {p.id === "Pro" && isCurrent && (
                <button onClick={onCancel} disabled={busy} className="mt-6 w-full rounded-full border border-coral/40 py-2.5 text-sm text-coral disabled:opacity-60">
                  Cancel subscription
                </button>
              )}
            </motion.div>
          );
        })}
      </div>

      {status?.renewsAt && (
        <p className="mt-4 text-xs text-muted">Renews {new Date(status.renewsAt).toLocaleDateString()}</p>
      )}
    </div>
  );
};

export default Billing;
