import { useState } from "react";
import { CardElement, useElements, useStripe } from "@stripe/react-stripe-js";
import toast from "react-hot-toast";
import axiosSecure from "../api/axios";

const cardStyle = {
  style: {
    base: { fontSize: "16px", color: "#1B1B16", "::placeholder": { color: "#8a8a7a" } },
    invalid: { color: "#C1502E" },
  },
};

const CheckoutForm = ({ pkg, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await axiosSecure.post("/payments/create-payment-intent", { amount: pkg.price, credits: pkg.credits });
      const card = elements.getElement(CardElement);
      const result = await stripe.confirmCardPayment(data.clientSecret, { payment_method: { card } });
      if (result.error) {
        setError(result.error.message);
      } else if (result.paymentIntent.status === "succeeded") {
        await axiosSecure.post("/payments/confirm", {
          transactionId: result.paymentIntent.id,
          credits: pkg.credits,
          amount: pkg.price,
        });
        toast.success(`${pkg.credits} credits added!`);
        onSuccess?.();
      }
    } catch {
      setError("Payment could not be processed. If Stripe keys aren't configured, use the dummy payment option below.");
    } finally {
      setBusy(false);
    }
  };

  const onDummyPay = async () => {
    setBusy(true);
    try {
      await axiosSecure.post("/payments/confirm", {
        transactionId: "dummy_" + Date.now(),
        credits: pkg.credits,
        amount: pkg.price,
      });
      toast.success(`${pkg.credits} credits added (dummy payment).`);
      onSuccess?.();
    } catch {
      toast.error("Could not complete dummy payment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="rounded-lg border border-ink/15 px-4 py-3">
        <CardElement options={cardStyle} />
      </div>
      {error && <p className="text-xs text-coral">{error}</p>}
      <button disabled={!stripe || busy} className="w-full rounded-full bg-forest py-2.5 font-semibold text-paper disabled:opacity-60">
        {busy ? "Processing…" : `Pay $${pkg.price}`}
      </button>
      <button type="button" onClick={onDummyPay} disabled={busy} className="w-full rounded-full border border-ink/20 py-2.5 text-sm text-ink/60">
        Use dummy payment instead
      </button>
    </form>
  );
};

export default CheckoutForm;
