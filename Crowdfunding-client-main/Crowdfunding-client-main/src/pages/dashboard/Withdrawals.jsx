import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";

const MIN_CREDITS = 200;
const PLAN_FEE = { Free: 0.10, Pro: 0.05 };

const Withdrawals = () => {
  const { user } = useContext(AuthContext);
  const [raised, setRaised] = useState(0);
  const [creditsToWithdraw, setCreditsToWithdraw] = useState("");
  const [paymentSystem, setPaymentSystem] = useState("Stripe");
  const [accountNumber, setAccountNumber] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axiosSecure.get(`/campaigns/stats?email=${user.email}`).then((r) => setRaised(r.data.raised || 0));
  }, [user.email]);

  const fee = PLAN_FEE[user.plan] ?? PLAN_FEE.Free;
  const grossUsd = (Number(creditsToWithdraw) || 0) / 20;
  const feeUsd = grossUsd * fee;
  const netUsd = (grossUsd - feeUsd).toFixed(2);
  const eligible = raised >= MIN_CREDITS;

  const onSubmit = async (e) => {
    e.preventDefault();
    const credits = Number(creditsToWithdraw);
    if (credits > raised) return toast.error("You cannot withdraw more than your raised credits.");
    setBusy(true);
    try {
      await axiosSecure.post("/withdrawals", {
        creator_email: user.email, creator_name: user.name,
        withdrawal_credit: credits, payment_system: paymentSystem, account_number: accountNumber,
      });
      toast.success("Withdrawal request submitted");
      setCreditsToWithdraw(""); setAccountNumber("");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Withdrawal request failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-semibold">Withdrawals</h1>
      <div className="mt-4 ticket p-5 text-paper">
        <p className="font-mono text-xs text-gold/70">Creator Total Earnings</p>
        <p className="mt-1 font-display text-2xl font-semibold">{raised} credits <span className="text-gold">≈ ${(raised / 20).toFixed(2)}</span></p>
        <p className="mt-1 text-xs text-paper/60">Withdrawals open once you clear {MIN_CREDITS} credits ($10). 20 credits = $1.</p>
        <p className="mt-2 text-xs text-gold">Your plan: {user.plan || "Free"} — {(fee * 100).toFixed(0)}% platform fee per withdrawal.</p>
      </div>

      {!eligible ? (
        <p className="mt-6 rounded-lg bg-gold/10 px-4 py-3 text-sm text-gold-dark">
          You need at least {MIN_CREDITS} credits raised before you can request a withdrawal.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-xl surface p-6">
          <div>
            <label className="text-sm text-muted">Credits To Withdraw</label>
            <input required type="number" min={1} max={raised} value={creditsToWithdraw}
              onChange={(e) => setCreditsToWithdraw(e.target.value)}
              className="mt-1 input-field" />
          </div>
          <div>
            <label className="text-sm text-muted">Estimated payout</label>
            <div className="mt-1 space-y-1 rounded-lg border border-ink/15 dark:border-paper/15 px-4 py-2.5 text-sm">
              <div className="flex justify-between text-muted"><span>Gross ({creditsToWithdraw || 0} credits)</span><span className="font-mono">${grossUsd.toFixed(2)}</span></div>
              <div className="flex justify-between text-coral"><span>Platform fee ({(fee * 100).toFixed(0)}%)</span><span className="font-mono">-${feeUsd.toFixed(2)}</span></div>
              <div className="flex justify-between border-t border-ink/10 dark:border-paper/10 pt-1 font-semibold"><span>Net payout</span><span className="font-mono">${netUsd}</span></div>
            </div>
          </div>
          <div>
            <label className="text-sm text-muted">Select Payment System</label>
            <select value={paymentSystem} onChange={(e) => setPaymentSystem(e.target.value)} className="mt-1 input-field">
              {["Stripe", "Bkash", "Rocket", "Nagad"].map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm text-muted">Account Number</label>
            <input required value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)}
              className="mt-1 input-field" />
          </div>
          {Number(creditsToWithdraw) > raised || !creditsToWithdraw ? (
            Number(creditsToWithdraw) > raised
              ? <p className="text-sm text-coral">Insufficient credit</p>
              : <button disabled={busy} className="w-full rounded-full bg-forest py-3 font-semibold text-paper disabled:opacity-60">{busy ? "Submitting…" : "Withdraw"}</button>
          ) : (
            <button disabled={busy} className="w-full rounded-full bg-forest py-3 font-semibold text-paper disabled:opacity-60">{busy ? "Submitting…" : "Withdraw"}</button>
          )}
        </form>
      )}
    </div>
  );
};

export default Withdrawals;
