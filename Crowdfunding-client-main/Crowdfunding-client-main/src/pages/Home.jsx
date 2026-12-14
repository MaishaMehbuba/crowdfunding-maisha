import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";
import { motion, AnimatePresence } from "framer-motion";
import { FiArrowUpRight, FiCheckCircle, FiChevronDown, FiPlay } from "react-icons/fi";
import toast from "react-hot-toast";
import "swiper/css";
import "swiper/css/pagination";
import axiosSecure from "../api/axios";
import CampaignCard from "../components/CampaignCard";
import SkeletonCard from "../components/SkeletonCard";
import Seo from "../components/Seo";

const slides = [
  { title: "Power a cleaner, smarter neighbourhood", subtitle: "Help a student-led solar rover bring practical clean-energy learning to local schools.", tag: "01 — Technology", image: "https://webapi.sandiego.edu/assets/mypostings/images/d14/d14c4cec2f1f53b4ec13af48f3c9e2eb.webp", campaign: "Solar Rover Lab", category: "Technology", daysLeft: "14 days left", progress: 72, raised: "1,440 credits raised", backers: "86 backers" },
  { title: "Put more learning within reach", subtitle: "Back community-led lessons, books, and workshops for children who deserve a stronger start.", tag: "02 — Community", image: "https://pontinesia.com/creator/berita/240909132211.jpg", campaign: "Open Air Learning Club", category: "Community", daysLeft: "9 days left", progress: 58, raised: "870 credits raised", backers: "54 backers" },
  { title: "Give independent art room to grow", subtitle: "Support artists with the materials, space, and community needed to turn a first sketch into a finished work.", tag: "03 — Creative", image: "https://dm0qx8t0i9gc9.cloudfront.net/thumbnails/video/SNv7Pyhimz0q0vg/videoblocks-femaly-artist-working-in-a-minimalistic-loft-styled-art-studio-finishing-up-her-work-adding-little-detailes-to-the-painting_h9mdnjdg__thumbnail-1080_15.png", campaign: "Studio After Sunset", category: "Art", daysLeft: "21 days left", progress: 84, raised: "2,100 credits raised", backers: "123 backers" },
];

const howItWorks = [
  { h: "Launch", p: "Creators submit a campaign with a goal, deadline, and reward tiers." },
  { h: "Review", p: "The platform approves campaigns before they go live to supporters." },
  { h: "Back", p: "Supporters spend credits to pledge toward campaigns they believe in." },
  { h: "Withdraw", p: "Once a campaign clears 200 credits, creators can cash out in dollars." },
];

const impactStats = [
  { n: "2,400+", l: "Credits pledged this month" },
  { n: "180", l: "Campaigns launched to date" },
  { n: "63", l: "Categories represented" },
  { n: "98%", l: "Withdrawals processed on time" },
];

const platformBenefits = [
  { title: "Back with confidence", text: "Every contribution stays traceable, from pledge to payout." },
  { title: "Build in public", text: "Give supporters meaningful updates, milestones, and rewards." },
  { title: "Keep the momentum", text: "Use credits across campaigns without a checkout every time." },
];

const testimonials = [
  { name: "Amina R.", role: "Supporter", quote: "I like that my credits feel like real receipts — I can see exactly where each pledge went.", photo: "https://i.pravatar.cc/100?img=47" },
  { name: "Tarek H.", role: "Creator", quote: "Getting approved and tracking contributions in one dashboard saved me hours every week.", photo: "https://i.pravatar.cc/100?img=12" },
  { name: "Priya S.", role: "Supporter", quote: "The notification pop-up keeps me in the loop the second a creator approves my pledge.", photo: "https://i.pravatar.cc/100?img=32" },
  { name: "Jonas W.", role: "Creator", quote: "Withdrawals felt transparent — the math was clear before I ever clicked withdraw.", photo: "https://i.pravatar.cc/100?img=5" },
];

const faqs = [
  { q: "How do credits work?", a: "You buy credit packages with real money (e.g. 100 credits for $10). Credits are what you use to pledge toward campaigns — no repeated checkout for every pledge." },
  { q: "When can a creator withdraw funds?", a: "Once a campaign has raised at least 200 credits ($10 equivalent), the creator can request a withdrawal at a fixed rate of 20 credits = $1." },
  { q: "What happens if my pledge is rejected?", a: "If a creator rejects your contribution, the credits are refunded to your account automatically — no action needed on your side." },
  { q: "Is there a fee for supporters?", a: "No. Supporters only pay for the credit packages they purchase; every credit goes toward pledges at face value." },
];

const Home = () => {
  const [top, setTop] = useState([]);
  const [loadingTop, setLoadingTop] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    axiosSecure.get("/campaigns/top")
      .then((res) => setTop(res.data))
      .catch(() => setTop([]))
      .finally(() => setLoadingTop(false));
  }, []);

  const onNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(newsletterEmail)) return toast.error("Enter a valid email address.");
    toast.success("Subscribed! Watch your inbox for new campaigns.");
    setNewsletterEmail("");
  };

  return (
    <div>
      <Seo title="Home" description="A ledger-simple crowdfunding platform — pledge credits, launch campaigns, track every contribution." />
      {/* 1. Hero */}
      <section className="hero-aurora relative overflow-hidden bg-forest text-paper">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="hero-orbit pointer-events-none absolute -right-44 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 rounded-full border border-gold/20" />
        <div className="pointer-events-none absolute -left-24 top-8 h-64 w-64 rounded-full bg-sage/20 blur-3xl" />
        <Swiper modules={[Autoplay, Pagination]} autoplay={{ delay: 5000, disableOnInteraction: false }}
          pagination={{ clickable: true }} loop className="hero-swiper relative">
          {slides.map((s, i) => (
            <SwiperSlide key={i}>
              <div className="mx-auto grid min-h-[67vh] max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-[1.1fr_.9fr] md:px-8 lg:min-h-[72vh]">
                <div>
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="mb-5 flex items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1 font-mono text-xs text-gold"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold" /> {s.tag}</span>
                    <span className="text-xs text-paper/55">Made for ideas worth backing</span>
                  </motion.div>
                  <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="max-w-2xl font-display text-5xl font-semibold leading-[.98] tracking-tight md:text-6xl lg:text-7xl">{s.title}</motion.h1>
                  <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }} className="mt-6 max-w-xl text-paper/70 md:text-lg">{s.subtitle}</motion.p>
                  <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }} className="mt-8 flex flex-wrap gap-3">
                    <Link to="/explore" className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 font-semibold text-forest transition hover:-translate-y-0.5 hover:bg-gold-light">Explore campaigns <FiArrowUpRight /></Link>
                    <Link to="/register" className="inline-flex items-center gap-2 rounded-full border border-paper/30 px-6 py-3 text-paper transition hover:border-gold hover:bg-paper/5 hover:text-gold"><FiPlay size={15} /> Start a campaign</Link>
                  </motion.div>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }} className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-sm text-paper/70">
                    <span className="inline-flex items-center gap-2"><FiCheckCircle className="text-gold" /> Transparent credit history</span>
                    <span className="inline-flex items-center gap-2"><FiCheckCircle className="text-gold" /> Creator-friendly payouts</span>
                  </motion.div>
                </div>

                <motion.div initial={{ opacity: 0, scale: 0.94, x: 24 }} animate={{ opacity: 1, scale: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.15 }} className="relative mx-auto w-full max-w-md">
                  <div className="absolute inset-6 rounded-[2rem] bg-gold/20 blur-3xl" />
                  <div className="relative overflow-hidden rounded-[2rem] border border-paper/15 bg-forest-light/85 p-5 shadow-2xl backdrop-blur">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(201,154,67,.22),_transparent_42%)]" />
                    <div className="relative flex items-center justify-between text-xs text-paper/60"><span className="font-mono text-gold">FEATURED NOW</span><span className="rounded-full bg-sage/25 px-2 py-1 text-sage">Live</span></div>
                    <img src={s.image} alt={s.campaign} className="relative mx-auto my-4 h-52 w-full rounded-2xl object-cover shadow-[0_20px_25px_rgba(0,0,0,.28)] md:h-60" />
                    <div className="relative rounded-2xl border border-paper/10 bg-black/10 p-4">
                      <div className="flex items-start justify-between gap-4"><div><p className="font-display text-xl">{s.campaign}</p><p className="mt-1 text-xs text-paper/55">{s.category} · {s.daysLeft}</p></div><span className="font-mono text-sm text-gold">{s.progress}%</span></div>
                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-paper/10"><motion.div initial={{ width: 0 }} animate={{ width: `${s.progress}%` }} transition={{ delay: 0.7, duration: 1 }} className="h-full rounded-full bg-gold" /></div>
                      <div className="mt-3 flex justify-between text-xs text-paper/60"><span>{s.raised}</span><span>{s.backers}</span></div>
                    </div>
                  </div>
                  <div className="absolute -bottom-5 -left-8 hidden rounded-2xl border border-paper/10 bg-forest/95 px-4 py-3 shadow-xl backdrop-blur sm:block"><p className="font-mono text-xs text-gold">THIS MONTH</p><p className="mt-1 font-display text-xl">2,400+ pledges</p></div>
                </motion.div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      <section className="relative z-10 mx-auto -mt-1 max-w-7xl px-5 md:px-8">
        <div className="grid overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-xl dark:border-paper/10 dark:bg-forest-light md:grid-cols-3">
          {platformBenefits.map((benefit, index) => (
            <motion.div key={benefit.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.1 }} className="border-b border-ink/10 p-6 last:border-b-0 dark:border-paper/10 md:border-b-0 md:border-r md:last:border-r-0">
              <span className="font-mono text-xs text-gold-dark">0{index + 1}</span><h2 className="mt-2 text-lg font-semibold">{benefit.title}</h2><p className="mt-2 text-sm text-muted">{benefit.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 2. Top Funded Campaigns */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <span className="font-mono text-xs text-gold-dark">Leaderboard</span>
            <h2 className="mt-1 text-3xl font-semibold md:text-4xl">Top Funded Campaigns</h2>
          </div>
          <Link to="/explore" className="hidden text-sm text-forest dark:text-gold underline decoration-gold decoration-2 underline-offset-4 md:block">See all →</Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loadingTop && Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
          {!loadingTop && top.length === 0 && <p className="col-span-full text-center text-muted">No approved campaigns yet — be the first to launch one.</p>}
          {top.map((c, i) => <CampaignCard key={c._id} campaign={c} index={i} />)}
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="bg-forest-light py-20 text-paper">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <span className="font-mono text-xs text-gold">How It Works</span>
          <h2 className="mt-1 mb-10 text-3xl font-semibold md:text-4xl">From idea to ledger entry</h2>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {howItWorks.map((it, i) => (
              <motion.div key={it.h} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="ticket p-5">
                <span className="font-mono text-xs text-gold/70">0{i + 1}</span>
                <h3 className="mt-2 font-display text-xl font-semibold">{it.h}</h3>
                <p className="mt-2 text-sm text-paper/70">{it.p}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Explore by Category */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <span className="font-mono text-xs text-gold-dark">Explore by Category</span>
        <h2 className="mt-1 mb-10 text-3xl font-semibold md:text-4xl">Pick a lane, back a project</h2>
        <div className="flex flex-wrap gap-3">
          {["Technology", "Art", "Community", "Health", "Music", "Education", "Environment", "Games"].map((cat) => (
            <Link key={cat} to={`/explore?category=${cat}`}
              className="rounded-full border border-ink/15 dark:border-paper/15 bg-white dark:bg-forest-light px-5 py-2.5 text-sm transition hover:border-gold hover:text-gold-dark">
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Platform Impact in Numbers */}
      <section className="bg-ink dark:bg-black/40 py-20 text-paper">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <span className="font-mono text-xs text-gold">Platform Impact</span>
          <h2 className="mt-1 mb-10 text-3xl font-semibold md:text-4xl">The numbers, kept honest</h2>
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {impactStats.map((s, i) => (
              <motion.div key={s.l} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                <p className="font-display text-4xl font-semibold text-gold">{s.n}</p>
                <p className="mt-1 text-sm text-paper/60">{s.l}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Testimonials */}
      <section className="mx-auto max-w-4xl px-5 py-20 md:px-8">
        <span className="font-mono text-xs text-gold-dark">What people say</span>
        <h2 className="mt-1 mb-10 text-3xl font-semibold md:text-4xl">From the ledger of thanks</h2>
        <Swiper modules={[Autoplay, Pagination]} autoplay={{ delay: 4500 }} pagination={{ clickable: true }} loop className="testimonial-swiper pb-10">
          {testimonials.map((t) => (
            <SwiperSlide key={t.name}>
              <div className="rounded-2xl border border-ink/10 dark:border-paper/10 bg-white dark:bg-forest-light p-8 text-center">
                <img src={t.photo} alt={t.name} className="mx-auto h-16 w-16 rounded-full border-2 border-gold object-cover" />
                <p className="mt-4 font-display text-lg italic">"{t.quote}"</p>
                <p className="mt-3 text-sm font-semibold">{t.name}</p>
                <p className="text-xs text-muted">{t.role}</p>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* 7. FAQ */}
      <section className="bg-forest-light py-20 text-paper">
        <div className="mx-auto max-w-3xl px-5 md:px-8">
          <span className="font-mono text-xs text-gold">FAQ</span>
          <h2 className="mt-1 mb-10 text-3xl font-semibold md:text-4xl">Questions, answered plainly</h2>
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <div key={f.q} className="overflow-hidden rounded-lg border border-paper/15">
                <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="flex w-full items-center justify-between px-5 py-4 text-left font-medium">
                  {f.q}
                  <FiChevronDown className={`transition ${openFaq === i ? "rotate-180 text-gold" : ""}`} />
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <p className="px-5 pb-4 text-sm text-paper/70">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Newsletter / CTA */}
      <section className="mx-auto max-w-4xl px-5 py-20 text-center md:px-8">
        <span className="font-mono text-xs text-gold-dark">Stay in the loop</span>
        <h2 className="mt-1 text-3xl font-semibold md:text-4xl">Get new campaigns in your inbox</h2>
        <p className="mt-3 text-muted">One email a week, no spam — just the campaigns worth backing.</p>
        <form onSubmit={onNewsletterSubmit} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
          <input type="email" required value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)}
            placeholder="you@example.com" className="input-field" />
          <button className="whitespace-nowrap rounded-full bg-forest px-6 py-2.5 font-semibold text-paper transition hover:bg-forest-light">Subscribe</button>
        </form>
      </section>
    </div>
  );
};

export default Home;
