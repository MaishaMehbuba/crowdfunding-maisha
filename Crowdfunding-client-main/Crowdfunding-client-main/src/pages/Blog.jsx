import { motion } from "framer-motion";

const posts = [
  { title: "Why we chose credits over direct payments", date: "June 2, 2026", excerpt: "Direct card payments on every pledge meant friction and fees on every single contribution. Credits let supporters check out once and back a dozen campaigns without re-entering payment details.", tag: "Product" },
  { title: "How campaign approval keeps the platform honest", date: "May 14, 2026", excerpt: "Every campaign passes through an admin review before it's visible to supporters. Here's what reviewers actually check for before hitting approve.", tag: "Trust & Safety" },
  { title: "A creator's guide to writing a fundable campaign story", date: "April 22, 2026", excerpt: "The campaigns that clear their funding goal fastest share a few things in common — a specific ask, a believable timeline, and photos that aren't stock images.", tag: "Creators" },
  { title: "What happens to your credits when a campaign is rejected", date: "March 30, 2026", excerpt: "Rejected pledges are refunded automatically, the moment a creator declines them. Here's the full lifecycle of a contribution, start to finish.", tag: "Product" },
];

const Blog = () => (
  <div className="mx-auto max-w-5xl px-5 py-16 md:px-8">
    <span className="font-mono text-xs text-gold-dark">Notes from the team</span>
    <h1 className="mt-1 text-3xl font-semibold md:text-4xl">Blog</h1>

    <div className="mt-10 space-y-6">
      {posts.map((p, i) => (
        <motion.article key={p.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ delay: i * 0.06 }} className="surface rounded-xl p-6">
          <div className="flex items-center gap-3 text-xs text-gold-dark">
            <span className="rounded-full bg-gold/15 px-2.5 py-1">{p.tag}</span>
            <span className="text-muted">{p.date}</span>
          </div>
          <h2 className="mt-3 font-display text-xl font-semibold">{p.title}</h2>
          <p className="mt-2 text-sm text-muted">{p.excerpt}</p>
        </motion.article>
      ))}
    </div>
  </div>
);

export default Blog;
