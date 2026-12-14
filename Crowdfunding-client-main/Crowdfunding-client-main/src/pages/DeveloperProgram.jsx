import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowUpRight, FiCheckCircle, FiCode, FiCompass, FiCpu, FiUsers } from "react-icons/fi";
import Seo from "../components/Seo";

const benefits = [
  { icon: FiCpu, title: "Build in the open", text: "Share prototypes, research, and useful tools with early believers." },
  { icon: FiUsers, title: "Find your first community", text: "Turn interested supporters into testers, advocates, and collaborators." },
  { icon: FiCompass, title: "Stay focused", text: "Use clear milestones and transparent updates to keep your launch moving." },
];

const DeveloperProgram = () => (
  <div>
    <Seo title="Developer Program" description="A launch program for builders creating useful technology projects." />
    <section className="relative overflow-hidden bg-forest px-5 py-20 text-paper md:px-8 md:py-28">
      <div className="hero-grid pointer-events-none absolute inset-0 opacity-25" />
      <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-gold/15 blur-3xl" />
      <div className="relative mx-auto max-w-7xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1 font-mono text-xs text-gold"><FiCode /> FOUNDED DEVELOPER PROGRAM</span>
        <div className="mt-8 grid gap-12 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
          <div><h1 className="max-w-3xl text-5xl font-semibold leading-[.98] md:text-7xl">Your next build deserves a first community.</h1><p className="mt-6 max-w-xl text-lg text-paper/70">Founded helps independent developers, student teams, and open-source builders validate an idea, rally supporters, and fund the work that matters.</p><div className="mt-8 flex flex-wrap gap-3"><Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-forest transition hover:bg-gold-light">Join the program <FiArrowUpRight /></Link><Link to="/creator-toolkit" className="rounded-full border border-paper/25 px-6 py-3 hover:border-gold hover:text-gold">View creator toolkit</Link></div></div>
          <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="rounded-[2rem] border border-paper/15 bg-white/5 p-6 backdrop-blur"><p className="font-mono text-xs text-gold">PROGRAM SNAPSHOT</p><div className="mt-8 grid grid-cols-2 gap-5"><div><p className="font-display text-4xl">3</p><p className="mt-1 text-sm text-paper/60">steps to launch</p></div><div><p className="font-display text-4xl">0</p><p className="mt-1 text-sm text-paper/60">gatekeepers needed</p></div></div><div className="mt-8 border-t border-paper/10 pt-5 text-sm text-paper/70">Best for developer tools, climate tech, student prototypes, community infrastructure, and open-source projects.</div></motion.div>
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8"><span className="font-mono text-xs text-gold-dark">Why developers choose Founded</span><h2 className="mt-3 max-w-2xl text-3xl font-semibold md:text-5xl">A launchpad with less noise and more signal.</h2><div className="mt-10 grid gap-5 md:grid-cols-3">{benefits.map(({ icon: Icon, title, text }, index) => <motion.article key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }} className="surface rounded-2xl p-7"><Icon size={24} className="text-gold-dark" /><h3 className="mt-7 text-xl font-semibold">{title}</h3><p className="mt-3 text-sm text-muted">{text}</p></motion.article>)}</div></section>
    <section className="bg-paper/70 px-5 py-20 dark:bg-black/15 md:px-8"><div className="mx-auto grid max-w-7xl gap-8 rounded-3xl border border-gold/25 bg-gold/10 p-8 md:grid-cols-[.8fr_1.2fr] md:p-12"><div><span className="font-mono text-xs text-gold-dark">HOW IT WORKS</span><h2 className="mt-3 text-3xl font-semibold">From repository to real momentum.</h2></div><ol className="space-y-4">{["Create a Creator account and add your project.", "Set a specific funding goal, timeline, and milestone plan.", "Invite your community, publish updates, and deliver progress."].map((step, index) => <li key={step} className="flex gap-4 text-sm"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest font-mono text-xs text-gold">0{index + 1}</span><span className="pt-1"><FiCheckCircle className="mr-2 inline text-sage" />{step}</span></li>)}</ol></div></section>
  </div>
);

export default DeveloperProgram;
