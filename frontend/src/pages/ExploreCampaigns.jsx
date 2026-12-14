import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axiosSecure from "../api/axios";
import CampaignCard from "../components/CampaignCard";
import SkeletonCard from "../components/SkeletonCard";
import Seo from "../components/Seo";

const categories = ["All", "Technology", "Art", "Community", "Health", "Music", "Education", "Environment", "Games"];
const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "goal_high", label: "Funding Goal: High to Low" },
  { value: "goal_low", label: "Funding Goal: Low to High" },
  { value: "most_funded", label: "Most Funded" },
  { value: "deadline", label: "Deadline: Soonest" },
];
const PAGE_SIZE = 6;

const ExploreCampaigns = () => {
  const [params, setParams] = useSearchParams();
  const [allCampaigns, setAllCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const category = params.get("category") || "All";
  const search = params.get("search") || "";
  const sort = params.get("sort") || "newest";

  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams();
    if (category !== "All") query.set("category", category);
    if (search) query.set("search", search);
    axiosSecure.get(`/campaigns?${query.toString()}`)
      .then((res) => setAllCampaigns(res.data))
      .catch(() => setAllCampaigns([]))
      .finally(() => setLoading(false));
    setPage(1);
  }, [category, search]);

  const sorted = [...allCampaigns].sort((a, b) => {
    if (sort === "goal_high") return b.funding_goal - a.funding_goal;
    if (sort === "goal_low") return a.funding_goal - b.funding_goal;
    if (sort === "most_funded") return (b.amount_raised || 0) - (a.amount_raised || 0);
    if (sort === "deadline") return new Date(a.deadline) - new Date(b.deadline);
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const visible = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === "All" || !value) next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-14 md:px-8">
      <Seo title="Explore Campaigns" description="Search and filter live campaigns by category, funding goal, and deadline." />
      <span className="font-mono text-xs text-gold-dark">Browse</span>
      <h1 className="mt-1 text-3xl font-semibold md:text-4xl">Explore Campaigns</h1>

      <div className="mt-8 flex flex-col gap-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <input
            defaultValue={search}
            onKeyDown={(e) => { if (e.key === "Enter") updateParam("search", e.target.value); }}
            placeholder="Search campaigns… (press Enter)"
            className="input-field sm:max-w-xs"
          />
          <select value={sort} onChange={(e) => updateParam("sort", e.target.value)} className="input-field sm:max-w-xs">
            {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c} onClick={() => updateParam("category", c)}
              className={`rounded-full px-4 py-1.5 text-xs transition ${category === c ? "bg-forest text-paper" : "border border-ink/15 dark:border-paper/15 hover:border-gold"}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading && Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        {!loading && visible.length === 0 && <p className="col-span-full text-center text-muted">No campaigns match yet — check back soon.</p>}
        {!loading && visible.map((c, i) => <CampaignCard key={c._id} campaign={c} index={i} />)}
      </div>

      {!loading && pageCount > 1 && (
        <div className="mt-10 flex justify-center gap-2">
          {Array.from({ length: pageCount }).map((_, i) => (
            <button key={i} onClick={() => setPage(i + 1)}
              className={`h-9 w-9 rounded-full text-sm ${page === i + 1 ? "bg-forest text-paper" : "border border-ink/15 dark:border-paper/15"}`}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExploreCampaigns;
