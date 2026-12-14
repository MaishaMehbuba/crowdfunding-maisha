import { useState } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { motion } from "framer-motion";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";
import CheckoutForm from "../../components/CheckoutForm";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "");

const packages = [
  { credits: 100, price: 10 },
  { credits: 300, price: 25 },
  { credits: 800, price: 60 },
  { credits: 1500, price: 110 },
];

const PurchaseCredit = () => {
  const { refreshUser } = useContext(AuthContext);
  const [selected, setSelected] = useState(null);

  return (
    <div>
      <h1 className="text-2xl font-semibold">Purchase Credit</h1>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {packages.map((p, i) => (
          <motion.button key={p.credits} onClick={() => setSelected(p)}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className={`ticket p-6 text-left text-paper transition ${selected?.credits === p.credits ? "ring-2 ring-gold" : ""}`}>
            <p className="font-mono text-xs text-gold/70">Package</p>
            <p className="mt-2 font-display text-2xl font-semibold">{p.credits} credits</p>
            <p className="mt-1 text-gold">${p.price}</p>
          </motion.button>
        ))}
      </div>

      {selected && (
        <div className="mt-8 max-w-md rounded-xl surface p-6">
          <h3 className="font-display text-lg font-semibold">Pay ${selected.price} for {selected.credits} credits</h3>
          <div className="mt-4">
            <Elements stripe={stripePromise}>
              <CheckoutForm pkg={selected} onSuccess={() => { refreshUser(); setSelected(null); }} />
            </Elements>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchaseCredit;
