import { motion } from "framer-motion";
import { FiTarget, FiShield, FiUsers } from "react-icons/fi";
import Seo from "../components/Seo";

const values = [
  { icon: FiTarget, title: "Transparent by default", body: "Every credit pledged, approved, or refunded is logged — no hidden balances, no surprise fees." },
  { icon: FiShield, title: "Reviewed campaigns", body: "Admins vet every campaign before it goes public, so supporters back projects with confidence." },
  { icon: FiUsers, title: "Built for both sides", body: "Creators get a real fundraising dashboard; supporters get a clear ledger of where their money went." },
];

const About = () => (
  <div>
    <Seo title="About" description="Why Founded tracks every credit like a ledger entry — transparent campaigns, reviewed by admins before they go live." />
    <section className="bg-forest px-5 py-20 text-paper md:px-8">
      <div className="mx-auto max-w-4xl text-center">
        <span className="font-mono text-xs text-gold">About Founded</span>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-2 font-display text-4xl font-semibold md:text-5xl">
          A crowdfunding ledger, not a black box
        </motion.h1>
        <p className="mx-auto mt-5 max-w-2xl text-paper/70">
          Founded started as a simple question: what if pledging money felt as traceable as a receipt? Every campaign, contribution, and withdrawal on this platform is recorded the same way a ledger records a transaction — timestamped, attributable, and reversible when something goes wrong.
        </p>
      </div>
    </section>

    <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {values.map((v, i) => (
          <motion.div key={v.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
            className="surface rounded-xl p-6">
            <v.icon className="text-gold" size={28} />
            <h3 className="mt-4 font-display text-lg font-semibold">{v.title}</h3>
            <p className="mt-2 text-sm text-muted">{v.body}</p>
          </motion.div>
        ))}
      </div>
    </section>

    <section className="bg-forest-light px-5 py-16 text-paper md:px-8">
      <div className="mx-auto max-w-4xl">
        <h2 className="font-display text-2xl font-semibold">How the credit system works</h2>
        <p className="mt-4 text-paper/70">
          Supporters buy credits once, then spend them across as many campaigns as they like — no repeated checkout flows.
          Creators only receive credits once a supporter's pledge is approved, and every rejected pledge is refunded automatically.
          When a campaign clears 200 raised credits, its creator can request a cash withdrawal at a fixed rate of 20 credits per dollar.
        </p>
      </div>
    </section>
  </div>
);

export default About;
