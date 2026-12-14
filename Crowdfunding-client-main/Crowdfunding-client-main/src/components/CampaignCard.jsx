import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import FundingMeter from "./FundingMeter";

const CampaignCard = ({ campaign, index = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay: index * 0.06 }}
    className="group overflow-hidden rounded-xl border border-ink/10 dark:border-paper/10 bg-white/60 dark:bg-forest-light shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
  >
    <div className="relative h-44 overflow-hidden">
      <img src={campaign.campaign_image_url} alt={campaign.campaign_title}
        className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      <span className="absolute left-3 top-3 rounded-full bg-forest/90 px-3 py-1 text-[11px] font-mono text-gold">{campaign.category}</span>
    </div>
    <div className="p-4">
      <h3 className="font-display text-lg font-semibold leading-snug text-ink dark:text-paper">{campaign.campaign_title}</h3>
      <p className="mt-1 text-xs text-muted">by {campaign.creator_name} · deadline {new Date(campaign.deadline).toLocaleDateString()}</p>
      <div className="mt-4">
        <FundingMeter raised={campaign.amount_raised || 0} goal={campaign.funding_goal} />
      </div>
      <Link to={`/campaign/${campaign._id}`}
        className="mt-4 inline-block rounded-full bg-forest px-4 py-2 text-sm text-paper transition hover:bg-forest-light">
        View Details
      </Link>
    </div>
  </motion.div>
);

export default CampaignCard;
