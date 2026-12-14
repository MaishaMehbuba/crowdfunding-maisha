import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowUpRight, FiBarChart2, FiCode, FiDatabase, FiLayers, FiShield, FiZap } from "react-icons/fi";
import Seo from "../components/Seo";

const capabilities = [
  { icon: FiZap, title: "Launch faster", text: "Turn a prototype, research project, or open-source idea into a fundable campaign." },
  { icon: FiLayers, title: "Milestones that matter", text: "Plan clear funding stages so backers understand exactly what their support unlocks." },
  { icon: FiBarChart2, title: "Signals, not guesswork", text: "Track progress, supporters, and funding activity from one creator workspace." },
  { icon: FiShield, title: "Transparent by design", text: "Every credit and contribution has a clear record from pledge to payout." },
];

const resources = [
  { icon: FiCode, label: "For builders", title: "Prototype funding guide", text: "A practical campaign structure for apps, tools, and developer products." },
  { icon: FiDatabase, label: "For research teams", title: "From demo to deployment", text: "Build trust around technical research with clear goals and delivery updates." },
  { icon: FiLayers, label: "For communities", title: "Open innovation playbook", text: "Bring collaborators, mentors, and early supporters around one public mission." },
];

const TechHub = () => (
  <div>
    <Seo title="Tech Hub" description="Resources and funding tools for builders, researchers, and innovation communities." />
    <section className="relative overflow-hidden bg-forest px-5 py-20 text-paper md:px-8 md:py-28">
      <div className="hero-grid pointer-events-none absolute inset-0 opacity-25" />
      <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_.8fr] lg:items-end">
        <div>
          <span className="rounded-full border border-gold/35 bg-gold/10 px-3 py-1 font-mono text-xs text-gold">FOUNDED TECH HUB</span>
          <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[.98] md:text-7xl">Fund the next useful thing.</h1>
          <p className="mt-6 max-w-xl text-lg text-paper/70">A home for product builders, researchers, makers, and community innovators who want to make their work visible and fundable.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-forest hover:bg-gold-light">Launch your project <FiArrowUpRight /></Link><Link to="/explore?category=Technology" className="rounded-full border border-paper/25 px-6 py-3 hover:border-gold hover:text-gold">Explore technology</Link></div>
        </div>
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="grid grid-cols-2 gap-3">
          {["01 · Validate", "02 · Rally", "03 · Build", "04 · Deliver"].map((item, index) => <div key={item} className={`rounded-2xl border border-paper/10 p-5 ${index === 0 ? "bg-gold text-forest" : "bg-white/5"}`}><p className="font-mono text-xs opacity-70">{item.split(" · ")[0]}</p><p className="mt-7 font-display text-xl">{item.split(" · ")[1]}</p></div>)}
        </motion.div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8"><span className="font-mono text-xs text-gold-dark">Purpose-built for ambitious work</span><h2 className="mt-2 max-w-2xl text-3xl font-semibold md:text-5xl">A calmer way to bring technical ideas to life.</h2><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{capabilities.map(({ icon: Icon, title, text }, index) => <motion.article key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.08 }} className="surface rounded-2xl p-6"><Icon className="text-gold-dark" size={22} /><h3 className="mt-6 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm text-muted">{text}</p></motion.article>)}</div></section>

    <section className="bg-paper/70 px-5 py-20 dark:bg-black/15 md:px-8"><div className="mx-auto max-w-7xl"><span className="font-mono text-xs text-gold-dark">Start with a stronger plan</span><div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end"><h2 className="text-3xl font-semibold md:text-4xl">Resources for your next launch</h2><Link to="/help" className="text-sm font-medium text-forest underline decoration-gold decoration-2 underline-offset-4 dark:text-gold">View support centre</Link></div><div className="mt-9 grid gap-5 md:grid-cols-3">{resources.map(({ icon: Icon, label, title, text }) => <article key={title} className="group rounded-2xl border border-ink/10 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg dark:border-paper/10 dark:bg-forest-light"><Icon className="text-gold" size={22} /><p className="mt-5 font-mono text-xs text-gold-dark">{label}</p><h3 className="mt-2 text-xl font-semibold">{title}</h3><p className="mt-2 text-sm text-muted">{text}</p><Link to="/register" className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-forest dark:text-gold">Get started <FiArrowUpRight /></Link></article>)}</div></div></section>
  </div>
);

export default TechHub;
