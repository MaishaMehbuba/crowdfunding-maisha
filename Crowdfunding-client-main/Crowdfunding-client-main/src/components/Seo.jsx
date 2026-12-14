import { Helmet } from "react-helmet-async";

const Seo = ({ title, description, image }) => (
  <Helmet>
    <title>{title ? `${title} — Founded` : "Founded — Crowdfunding, tracked like a ledger"}</title>
    <meta name="description" content={description || "Pledge credits, launch campaigns, and track every contribution transparently on Founded."} />
    <meta property="og:title" content={title ? `${title} — Founded` : "Founded"} />
    <meta property="og:description" content={description || "Pledge credits, launch campaigns, and track every contribution transparently on Founded."} />
    {image && <meta property="og:image" content={image} />}
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
  </Helmet>
);

export default Seo;
