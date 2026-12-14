import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import axiosSecure from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import FundingMeter from "../components/FundingMeter";
import CampaignCard from "../components/CampaignCard";
import Seo from "../components/Seo";
import { io } from "socket.io-client";

const CampaignDetails = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [campaign, setCampaign] = useState(null);
  const [related, setRelated] = useState([]);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    axiosSecure.get(`/campaigns/${id}`).then((res) => setCampaign(res.data));
  }, [id]);

  useEffect(() => {
    axiosSecure.get(`/engagement/campaigns/${id}/updates`).then((res) => setUpdates(res.data)).catch(() => setUpdates([]));
    axiosSecure.get(`/engagement/campaigns/${id}/comments`).then((res) => setComments(res.data)).catch(() => setComments([]));
    const socket = io(import.meta.env.VITE_API_URL || "http://localhost:5000", { transports: ["websocket", "polling"] });
    socket.on("campaign:update", ({ campaignId, update }) => { if (campaignId === id) setUpdates((current) => [update, ...current]); });
    socket.on("campaign:comment", ({ campaignId, comment: nextComment }) => { if (campaignId === id) setComments((current) => [nextComment, ...current]); });
    return () => socket.disconnect();
  }, [id]);

  useEffect(() => {
    if (!campaign) return;
    axiosSecure.get(`/campaigns?category=${campaign.category}`)
      .then((res) => setRelated(res.data.filter((c) => c._id !== campaign._id).slice(0, 3)))
      .catch(() => setRelated([]));
  }, [campaign]);

  const onContribute = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    if (user.role !== "Supporter") return toast.error("Only supporters can pledge credits.");
    const value = Number(amount);
    if (value < campaign.minimum_Contribution) return toast.error(`Minimum contribution is ${campaign.minimum_Contribution} credits.`);
    if (value > user.credits) return toast.error("You don't have enough credits — top up first.");
    setBusy(true);
    try {
      await axiosSecure.post("/contributions", { campaign_id: campaign._id, Contribution_amount: value });
      toast.success("Contribution submitted — waiting on creator approval.");
      setAmount("");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit contribution.");
    } finally {
      setBusy(false);
    }
  };

  const onReport = async () => {
    const reason = prompt("Why are you reporting this campaign as suspicious or fraudulent?");
    if (!reason) return;
    try {
      await axiosSecure.post("/reports", { campaign_id: campaign._id, campaign_title: campaign.campaign_title, reason });
      toast.success("Report submitted to the admin team");
    } catch {
      toast.error("Could not submit report");
    }
  };

  const onShare = async () => {
    const url = `${window.location.origin}/campaign/${id}?ref=${user?.referralCode || "share"}`;
    try {
      if (navigator.share) await navigator.share({ title: campaign.campaign_title, text: campaign.campaign_story.slice(0, 120), url });
      else { await navigator.clipboard.writeText(url); toast.success("Share link copied"); }
    } catch (error) { if (error?.name !== "AbortError") toast.error("Could not share this campaign"); }
  };
  const onBookmark = async () => {
    if (!user) return navigate("/login");
    try { await axiosSecure[saved ? "delete" : "post"](`/engagement/bookmarks/${id}`); setSaved((current) => !current); toast.success(saved ? "Removed from saved campaigns" : "Campaign saved"); }
    catch { toast.error("Could not update saved campaigns"); }
  };
  const onComment = async (event) => {
    event.preventDefault();
    if (!user) return navigate("/login");
    if (!comment.trim()) return;
    try { const { data } = await axiosSecure.post(`/engagement/campaigns/${id}/comments`, { body: comment }); setComments((current) => current.some((item) => item._id === data._id) ? current : [data, ...current]); setComment(""); }
    catch { toast.error("Could not post comment"); }
  };

  if (!campaign) {
    return (
      <div className="mx-auto max-w-5xl animate-pulse px-5 py-14 md:px-8">
        <div className="h-72 rounded-2xl bg-ink/10 dark:bg-paper/10 md:h-96" />
        <div className="mt-8 h-8 w-2/3 rounded bg-ink/10 dark:bg-paper/10" />
        <div className="mt-4 h-4 w-1/3 rounded bg-ink/10 dark:bg-paper/10" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-14 md:px-8">
      <Seo title={campaign.campaign_title} description={campaign.campaign_story?.slice(0, 150)} image={campaign.campaign_image_url} />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-2xl">
        <img src={campaign.campaign_image_url} alt={campaign.campaign_title} className="h-72 w-full object-cover md:h-96" />
      </motion.div>

      <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-3">
        <div className="md:col-span-2">
          <span className="rounded-full bg-forest px-3 py-1 font-mono text-xs text-gold">{campaign.category}</span>
          <h1 className="mt-3 font-display text-3xl font-semibold md:text-4xl">{campaign.campaign_title}</h1>
          <p className="mt-2 text-sm text-muted">by {campaign.creator_name} · deadline {new Date(campaign.deadline).toLocaleDateString()}</p>

          <div className="mt-6 surface rounded-xl p-5">
            <h3 className="font-display text-lg font-semibold">Overview</h3>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/80 dark:text-paper/80">{campaign.campaign_story}</p>
          </div>

          <div className="mt-6 surface rounded-xl p-5">
            <h3 className="font-display text-lg font-semibold">Key Information</h3>
            <dl className="mt-3 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted">Funding goal</dt><dd className="font-mono text-base">{campaign.funding_goal} credits</dd></div>
              <div><dt className="text-muted">Minimum pledge</dt><dd className="font-mono text-base">{campaign.minimum_Contribution} credits</dd></div>
              <div><dt className="text-muted">Category</dt><dd>{campaign.category}</dd></div>
              <div><dt className="text-muted">Deadline</dt><dd>{new Date(campaign.deadline).toLocaleDateString()}</dd></div>
            </dl>
          </div>

          <div className="mt-6 surface rounded-xl p-5">
            <h3 className="font-display text-lg font-semibold">What supporters receive</h3>
            <p className="mt-2 text-sm text-ink/70 dark:text-paper/70">{campaign.reward_info}</p>
          </div>

          <section className="mt-6 surface rounded-xl p-5" aria-labelledby="campaign-updates">
            <h3 id="campaign-updates" className="font-display text-lg font-semibold">Creator updates</h3>
            {updates.length ? updates.map((update) => <article key={update._id} className="mt-4 border-t border-ink/10 pt-4 dark:border-paper/10"><h4 className="font-medium">{update.title}</h4><p className="mt-1 text-sm text-muted">{update.body}</p></article>) : <p className="mt-2 text-sm text-muted">No updates posted yet.</p>}
          </section>

          <section className="mt-6 surface rounded-xl p-5" aria-labelledby="campaign-comments">
            <h3 id="campaign-comments" className="font-display text-lg font-semibold">Supporter discussion</h3>
            <form onSubmit={onComment} className="mt-4 flex gap-2"><input aria-label="Write a comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1500} className="input-field" placeholder="Ask a question or leave encouragement" /><button className="rounded-full bg-forest px-4 text-sm text-paper">Post</button></form>
            {comments.map((item) => <article key={item._id} className="mt-4 border-t border-ink/10 pt-3 text-sm dark:border-paper/10"><strong>{item.authorName}</strong><p className="mt-1 text-muted">{item.body}</p></article>)}
          </section>
        </div>

        <div>
          <div className="ticket p-5 text-paper">
            <FundingMeter compact raised={campaign.amount_raised || 0} goal={campaign.funding_goal} />
          </div>

          <form onSubmit={onContribute} className="mt-6 surface rounded-xl p-5">
            <h3 className="font-display text-lg font-semibold">Pledge credits</h3>
            <p className="mt-1 text-xs text-muted">Minimum {campaign.minimum_Contribution} credits</p>
            <input type="number" min={campaign.minimum_Contribution} required value={amount}
              onChange={(e) => setAmount(e.target.value)} placeholder="Amount in credits"
              className="input-field mt-4" />
            <button disabled={busy} className="mt-4 w-full rounded-full bg-forest py-2.5 font-semibold text-paper transition hover:bg-forest-light disabled:opacity-60">
              {busy ? "Submitting…" : "Contribute"}
            </button>
          </form>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={onShare} className="rounded-full border border-forest px-3 py-2 text-sm text-forest dark:text-gold">Share</button>
            <button onClick={onBookmark} className="rounded-full border border-forest px-3 py-2 text-sm text-forest dark:text-gold">{saved ? "Saved" : "Save"}</button>
          </div>

          {user && user.role === "Supporter" && (
            <button onClick={onReport} className="mt-4 w-full text-center text-xs text-coral underline">
              Report this campaign
            </button>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-16">
          <h2 className="mb-6 font-display text-2xl font-semibold">Related campaigns</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((c, i) => <CampaignCard key={c._id} campaign={c} index={i} />)}
          </div>
        </div>
      )}
    </div>
  );
};

export default CampaignDetails;
