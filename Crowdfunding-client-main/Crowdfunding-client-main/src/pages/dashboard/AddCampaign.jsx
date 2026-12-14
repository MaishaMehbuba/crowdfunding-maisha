import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axiosSecure from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";

const empty = {
  campaign_title: "", campaign_story: "", category: "Technology", funding_goal: "",
  minimum_Contribution: "", deadline: "", reward_info: "", campaign_image_url: "",
};

const AddCampaign = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const key = import.meta.env.VITE_IMGBB_API_KEY;
    if (!key) return toast.error("Add VITE_IMGBB_API_KEY to client/.env to enable image upload.");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("image", file);
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${key}`, { method: "POST", body });
      const data = await res.json();
      setForm((f) => ({ ...f, campaign_image_url: data.data.url }));
      toast.success("Image uploaded");
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axiosSecure.post("/campaigns", {
        ...form,
        funding_goal: Number(form.funding_goal),
        minimum_Contribution: Number(form.minimum_Contribution),
        creator_name: user.name,
        creator_email: user.email,
      });
      toast.success("Campaign submitted for admin approval");
      setForm(empty);
      navigate("/dashboard/my-campaigns");
    } catch {
      toast.error("Could not create campaign");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Add New Campaign</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-xl surface p-6">
        <input required name="campaign_title" placeholder="Campaign title" value={form.campaign_title} onChange={onChange}
          className="w-full rounded-lg border input-field" />
        <textarea required name="campaign_story" placeholder="Tell the full story of your campaign" value={form.campaign_story} onChange={onChange}
          rows={5} className="w-full rounded-lg border input-field" />
        <div className="grid grid-cols-2 gap-4">
          <select name="category" value={form.category} onChange={onChange} className="rounded-lg border border-ink/15 px-4 py-2.5">
            {["Technology", "Art", "Community", "Health", "Music", "Education", "Environment", "Games"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input required type="date" name="deadline" value={form.deadline} onChange={onChange} className="rounded-lg border border-ink/15 px-4 py-2.5" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <input required type="number" min={1} name="funding_goal" placeholder="Funding goal (credits)" value={form.funding_goal} onChange={onChange}
            className="rounded-lg border border-ink/15 px-4 py-2.5" />
          <input required type="number" min={1} name="minimum_Contribution" placeholder="Minimum contribution" value={form.minimum_Contribution} onChange={onChange}
            className="rounded-lg border border-ink/15 px-4 py-2.5" />
        </div>
        <textarea required name="reward_info" placeholder="What supporters receive for pledging" value={form.reward_info} onChange={onChange}
          rows={3} className="input-field" />
        <div>
          <label className="block text-sm text-muted">Cover image</label>
          <input type="file" accept="image/*" onChange={onImageUpload} className="mt-1 text-sm" />
          {uploading && <p className="text-xs text-gold-dark">Uploading…</p>}
          <input name="campaign_image_url" placeholder="…or paste an image URL" value={form.campaign_image_url} onChange={onChange}
            className="mt-2 input-field" />
        </div>
        <button disabled={busy} className="w-full rounded-full bg-forest py-3 font-semibold text-paper disabled:opacity-60">
          {busy ? "Submitting…" : "Add Campaign"}
        </button>
      </form>
    </div>
  );
};

export default AddCampaign;
