import nodemailer from "nodemailer";

const isConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

// Fails silently (logs only) if SMTP isn't configured — keeps the app usable in dev
// without an email provider, mirroring the Stripe/imgBB fallback pattern.
export const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    console.log(`[email skipped — SMTP not configured] To: ${to} | Subject: ${subject}`);
    return { skipped: true };
  }
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"Founded" <no-reply@founded.app>`,
      to, subject, html,
    });
    return { sent: true };
  } catch (err) {
    console.error("sendEmail failed:", err.message);
    return { sent: false, error: err.message };
  }
};

const wrapper = (title, bodyHtml) => `
  <div style="font-family:Inter,Arial,sans-serif;background:#F5F1E6;padding:32px;">
    <div style="max-width:480px;margin:0 auto;background:#0E2B22;border-radius:12px;padding:32px;color:#F5F1E6;">
      <h2 style="color:#C99A43;margin-top:0;">${title}</h2>
      ${bodyHtml}
      <p style="margin-top:32px;font-size:12px;color:#F5F1E680;">Founded — a ledger-simple crowdfunding platform.</p>
    </div>
  </div>
`;

export const emailTemplates = {
  verifyEmail: (link) => wrapper("Confirm your email", `<p>Welcome to Founded! Click below to verify your email address.</p><p><a href="${link}" style="color:#C99A43;">Verify my email →</a></p>`),
  resetPassword: (link) => wrapper("Reset your password", `<p>We received a request to reset your password. This link expires in 1 hour.</p><p><a href="${link}" style="color:#C99A43;">Reset password →</a></p><p style="font-size:12px;color:#F5F1E680;">If you didn't request this, you can ignore this email.</p>`),
  contributionApproved: (campaignTitle, amount) => wrapper("Contribution approved", `<p>Your pledge of <strong>${amount} credits</strong> to "<strong>${campaignTitle}</strong>" was approved.</p>`),
  contributionRejected: (campaignTitle, amount) => wrapper("Contribution rejected", `<p>Your pledge of <strong>${amount} credits</strong> to "<strong>${campaignTitle}</strong>" was rejected and refunded to your balance.</p>`),
  campaignStatus: (campaignTitle, status) => wrapper(`Campaign ${status}`, `<p>Your campaign "<strong>${campaignTitle}</strong>" was <strong>${status}</strong>.</p>`),
  withdrawalApproved: (credits, amount) => wrapper("Withdrawal approved", `<p>Your withdrawal of <strong>${credits} credits</strong> ($${amount}) has been processed.</p>`),
};
