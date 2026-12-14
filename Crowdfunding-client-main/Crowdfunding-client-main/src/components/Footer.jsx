import { Link } from "react-router-dom";
import { FiGithub, FiLinkedin, FiFacebook, FiMail, FiPhone } from "react-icons/fi";

const columns = [
  { title: "Platform", links: [["Explore Campaigns", "/explore"], ["Tech Hub", "/tech-hub"], ["Developer Program", "/developer-program"], ["Creator Toolkit", "/creator-toolkit"], ["About", "/about"]] },
  { title: "Support", links: [["Help & Support", "/help"], ["Contact", "/contact"], ["Privacy & Terms", "/privacy"]] },
];

const Footer = () => (
  <footer className="border-t border-gold/15 bg-forest px-5 py-12 text-paper/70 md:px-8">
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-4">
      <div className="sm:col-span-2 md:col-span-1">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold text-paper">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-forest">F</span>
          Founded
        </Link>
        <p className="mt-3 max-w-xs text-sm">Ledger-simple crowdfunding — supporters pledge credits, creators launch campaigns, everyone tracks the receipts.</p>
        <div className="mt-4 flex gap-5 text-lg">
          <a href="https://github.com/your-username" target="_blank" rel="noreferrer" aria-label="GitHub" className="hover:text-gold"><FiGithub /></a>
          <a href="https://linkedin.com/in/your-username" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:text-gold"><FiLinkedin /></a>
          <a href="https://facebook.com/your-username" target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:text-gold"><FiFacebook /></a>
        </div>
      </div>

      {columns.map((col) => (
        <div key={col.title}>
          <h4 className="font-display text-sm font-semibold text-gold">{col.title}</h4>
          <ul className="mt-3 space-y-2 text-sm">
            {col.links.map(([label, to]) => (
              <li key={to}><Link to={to} className="hover:text-gold">{label}</Link></li>
            ))}
          </ul>
        </div>
      ))}

      <div>
        <h4 className="font-display text-sm font-semibold text-gold">Contact</h4>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex items-center gap-2"><FiMail size={14} /> hello@founded.app</li>
          <li className="flex items-center gap-2"><FiPhone size={14} /> +880 1XXX-XXXXXX</li>
        </ul>
      </div>
    </div>
    <p className="mx-auto mt-10 max-w-7xl text-xs text-paper/40">© {new Date().getFullYear()} Founded. Built for the Junior MERN Stack Developer assessment.</p>
  </footer>
);

export default Footer;
