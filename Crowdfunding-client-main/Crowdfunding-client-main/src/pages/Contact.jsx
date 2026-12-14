import { useState } from "react";
import { motion } from "framer-motion";
import { FiMail, FiPhone, FiMapPin } from "react-icons/fi";
import axiosSecure from "../api/axios";

const emptyForm = { name: "", email: "", message: "" };

const Contact = () => {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Enter a valid email address.";
    if (form.message.trim().length < 10) errs.message = "Message should be at least 10 characters.";
    return errs;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await axiosSecure.post("/contact", form);
      setSuccess(true);
      setForm(emptyForm);
    } catch {
      setErrors({ form: "Could not send your message right now — please try again shortly." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 py-16 md:px-8">
      <span className="font-mono text-xs text-gold-dark">Get in touch</span>
      <h1 className="mt-1 text-3xl font-semibold md:text-4xl">Contact us</h1>
      <p className="mt-2 max-w-xl text-muted">Questions about a campaign, a withdrawal, or the platform itself — we read every message.</p>

      <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
        <div className="space-y-5 text-sm">
          <div className="flex items-center gap-3"><FiMail className="text-gold" /> hello@founded.app</div>
          <div className="flex items-center gap-3"><FiPhone className="text-gold" /> +880 1XXX-XXXXXX</div>
          <div className="flex items-center gap-3"><FiMapPin className="text-gold" /> Dhaka, Bangladesh</div>
        </div>

        <motion.form onSubmit={onSubmit} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="surface md:col-span-2 space-y-4 rounded-xl p-6">
          {success && <p className="rounded-md bg-sage/10 px-3 py-2 text-sm text-sage">Message sent — we'll get back to you soon.</p>}
          {errors.form && <p className="rounded-md bg-coral/10 px-3 py-2 text-sm text-coral">{errors.form}</p>}

          <div>
            <label className="mb-1 block text-sm text-muted" htmlFor="contact-name">Name</label>
            <input id="contact-name" name="name" value={form.name} onChange={onChange} className="input-field" />
            {errors.name && <p className="mt-1 text-xs text-coral">{errors.name}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted" htmlFor="contact-email">Email</label>
            <input id="contact-email" type="email" name="email" value={form.email} onChange={onChange} className="input-field" />
            {errors.email && <p className="mt-1 text-xs text-coral">{errors.email}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm text-muted" htmlFor="contact-message">Message</label>
            <textarea id="contact-message" name="message" rows={5} value={form.message} onChange={onChange} className="input-field" />
            {errors.message && <p className="mt-1 text-xs text-coral">{errors.message}</p>}
          </div>
          <button disabled={busy} className="w-full rounded-full bg-forest py-2.5 font-semibold text-paper transition hover:bg-forest-light disabled:opacity-60">
            {busy ? "Sending…" : "Send message"}
          </button>
        </motion.form>
      </div>
    </div>
  );
};

export default Contact;
