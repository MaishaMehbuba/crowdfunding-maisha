const sections = [
  { h: "1. What we collect", p: "We store your name, email, profile photo URL, and role at registration. Contribution, campaign, and withdrawal records are stored to keep the credit ledger accurate. We do not store raw payment card details — those are handled directly by Stripe." },
  { h: "2. How we use your data", p: "Your data is used to operate your account: matching contributions to campaigns, calculating your credit balance, sending you notifications about pledge activity, and displaying your public creator or supporter profile where relevant." },
  { h: "3. Data sharing", p: "We do not sell personal data. Campaign and payment processing partners (Stripe, imgBB) receive only what's necessary to complete a transaction or image upload on your behalf." },
  { h: "4. Your choices", p: "You can update your name and profile photo at any time from your dashboard Profile page. You can request account removal by contacting support." },
  { h: "5. Terms of use", p: "By using Founded, you agree not to submit fraudulent campaigns, misrepresent your identity, or attempt to circumvent the credit or withdrawal system. Violations may result in account suspension." },
  { h: "6. Changes to this policy", p: "We'll update this page if our data practices change materially, and note the effective date at the top." },
];

const Privacy = () => (
  <div className="mx-auto max-w-3xl px-5 py-16 md:px-8">
    <span className="font-mono text-xs text-gold-dark">Effective August 2026</span>
    <h1 className="mt-1 text-3xl font-semibold md:text-4xl">Privacy & Terms</h1>
    <div className="mt-8 space-y-6">
      {sections.map((s) => (
        <div key={s.h}>
          <h2 className="font-display text-lg font-semibold">{s.h}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{s.p}</p>
        </div>
      ))}
    </div>
  </div>
);

export default Privacy;
