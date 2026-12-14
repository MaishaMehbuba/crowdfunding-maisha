import { Link } from "react-router-dom";
import { FiArrowRight, FiCheckCircle, FiFileText, FiMessageCircle, FiTarget } from "react-icons/fi";
import Seo from "../components/Seo";

const steps = [
  { icon: FiTarget, title: "Shape your goal", text: "Set one concrete outcome, a funding target, and a realistic deadline." },
  { icon: FiFileText, title: "Tell a clear story", text: "Explain the problem, your approach, and what changes when the project succeeds." },
  { icon: FiMessageCircle, title: "Keep backers close", text: "Share milestones and decisions so your early community stays invested." },
];

const CreatorToolkit = () => <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-24"><Seo title="Creator Toolkit" description="Practical guidance for building a campaign supporters can understand and trust." /><section className="rounded-[2rem] bg-forest p-8 text-paper md:p-14"><span className="font-mono text-xs text-gold">CREATOR TOOLKIT</span><h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">Make a campaign people can believe in.</h1><p className="mt-5 max-w-2xl text-paper/70">Use this simple framework to turn your idea into a focused, credible launch.</p><Link to="/dashboard/add-campaign" className="mt-8 inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-forest">Create a campaign <FiArrowRight /></Link></section><section className="mt-16"><span className="font-mono text-xs text-gold-dark">The launch framework</span><div className="mt-8 grid gap-5 md:grid-cols-3">{steps.map(({ icon: Icon, title, text }, index) => <article key={title} className="surface rounded-2xl p-7"><span className="font-mono text-xs text-gold-dark">0{index + 1}</span><Icon className="mt-8 text-gold" size={25} /><h2 className="mt-5 text-2xl font-semibold">{title}</h2><p className="mt-3 text-sm text-muted">{text}</p></article>)}</div></section><section className="mt-16 grid gap-8 rounded-2xl border border-gold/25 bg-gold/10 p-8 md:grid-cols-2 md:p-10"><div><span className="font-mono text-xs text-gold-dark">Before you publish</span><h2 className="mt-3 text-3xl font-semibold">A strong campaign has the essentials.</h2></div><ul className="space-y-3 text-sm">{["A short, specific project title", "A visible funding goal and deadline", "A clear use for the funds", "Useful supporter rewards or updates"].map((item) => <li key={item} className="flex gap-3"><FiCheckCircle className="shrink-0 text-sage" size={18} />{item}</li>)}</ul></section></div>;

export default CreatorToolkit;
