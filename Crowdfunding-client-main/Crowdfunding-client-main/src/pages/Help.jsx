import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiChevronDown } from "react-icons/fi";
import { Link } from "react-router-dom";

const topics = [
  { q: "How do I get starting credits?", a: "Every new Supporter account receives 50 credits and every new Creator account receives 20 credits automatically at registration — one time only." },
  { q: "Why is my campaign still pending?", a: "New campaigns are reviewed by an admin before going live. This usually takes under 24 hours; you'll get a notification the moment it's approved or rejected." },
  { q: "Can I edit a campaign after submitting it?", a: "Yes — from My Campaigns you can update the title, story, and reward info at any time, even after it's approved." },
  { q: "What happens if I delete a campaign?", a: "Any supporters with an approved pledge on that campaign are automatically refunded their credits before the campaign is removed." },
  { q: "How long does a withdrawal take to process?", a: "Withdrawal requests are reviewed by an admin. Once marked successful, funds are sent through the payment system you selected." },
  { q: "I forgot my password — what now?", a: "Password resets aren't self-service yet in this build; reach out through the Contact page and we'll help you regain access." },
];

const Help = () => {
  const [open, setOpen] = useState(0);
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 md:px-8">
      <span className="font-mono text-xs text-gold-dark">Support</span>
      <h1 className="mt-1 text-3xl font-semibold md:text-4xl">Help & Support</h1>
      <p className="mt-2 text-muted">Can't find your answer here? <Link to="/contact" className="text-forest dark:text-gold underline">Contact us directly</Link>.</p>

      <div className="mt-8 space-y-3">
        {topics.map((t, i) => (
          <div key={t.q} className="overflow-hidden rounded-lg surface">
            <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between px-5 py-4 text-left font-medium">
              {t.q}
              <FiChevronDown className={`shrink-0 transition ${open === i ? "rotate-180 text-gold" : ""}`} />
            </button>
            <AnimatePresence>
              {open === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <p className="px-5 pb-4 text-sm text-muted">{t.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Help;
