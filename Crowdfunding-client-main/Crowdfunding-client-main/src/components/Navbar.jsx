import { useContext, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiSun, FiMoon, FiChevronDown } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import { ThemeContext } from "../context/ThemeContext";
import NotificationBell from "./NotificationBell";

const navLinkClass = ({ isActive }) =>
  `text-sm tracking-wide transition-colors ${isActive ? "text-gold" : "text-paper/80 hover:text-gold"}`;

const roleHome = { Supporter: "/dashboard/supporter-home", Creator: "/dashboard/creator-home", Admin: "/dashboard/admin-home" };

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gold/20 bg-forest/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold text-paper">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-forest">F</span>
          Founded
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLink to="/explore" className={navLinkClass}>Explore</NavLink>
          <NavLink to="/about" className={navLinkClass}>About</NavLink>
          <NavLink to="/blog" className={navLinkClass}>Blog</NavLink>
          <NavLink to="/tech-hub" className={navLinkClass}>Tech Hub</NavLink>

          {user && <NavLink to={roleHome[user.role]} className={navLinkClass}>Dashboard</NavLink>}

          {!user && (
            <>
              <NavLink to="/login" className={navLinkClass}>Login</NavLink>
              <NavLink to="/register" className={navLinkClass}>Register</NavLink>
            </>
          )}

          <button onClick={toggleTheme} aria-label="Toggle dark mode" className="text-paper/80 hover:text-gold">
            {theme === "dark" ? <FiSun size={18} /> : <FiMoon size={18} />}
          </button>

          {user && (
            <>
              <span className="rounded-full border border-gold/40 px-3 py-1 font-mono text-xs text-gold">{user.credits} credits</span>
              <NotificationBell />
              <div className="relative">
                <button onClick={() => setProfileOpen((p) => !p)} className="flex items-center gap-1.5">
                  <img src={user.photoURL || "https://api.dicebear.com/7.x/thumbs/svg?seed=" + user.email} alt={user.name}
                    className="h-8 w-8 rounded-full border border-gold/40 object-cover" />
                  <FiChevronDown className="text-paper/60" size={14} />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                      className="absolute right-0 mt-3 w-48 overflow-hidden rounded-lg border border-gold/20 bg-forest-light shadow-xl">
                      <Link to="/dashboard/profile" onClick={() => setProfileOpen(false)} className="block px-4 py-2.5 text-sm text-paper/85 hover:bg-forest">Profile</Link>
                      <Link to="/dashboard/settings" onClick={() => setProfileOpen(false)} className="block px-4 py-2.5 text-sm text-paper/85 hover:bg-forest">Settings</Link>
                      <button onClick={() => { setProfileOpen(false); logout(); }} className="block w-full px-4 py-2.5 text-left text-sm text-coral hover:bg-forest">Logout</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}

          <Link to="/developer-program"
            className="rounded-full bg-gold px-4 py-2 text-sm font-semibold text-forest transition hover:bg-gold-light">
            Join as Developer
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:hidden">
          <button onClick={toggleTheme} aria-label="Toggle dark mode" className="text-paper/80"> {theme === "dark" ? <FiSun size={20} /> : <FiMoon size={20} />}</button>
          <button className="text-paper" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex flex-col gap-4 overflow-hidden border-t border-gold/20 bg-forest px-5 py-5 md:hidden"
          >
            <NavLink to="/explore" onClick={() => setOpen(false)} className={navLinkClass}>Explore</NavLink>
            <NavLink to="/about" onClick={() => setOpen(false)} className={navLinkClass}>About</NavLink>
            <NavLink to="/blog" onClick={() => setOpen(false)} className={navLinkClass}>Blog</NavLink>
            <NavLink to="/tech-hub" onClick={() => setOpen(false)} className={navLinkClass}>Tech Hub</NavLink>
            {user && <NavLink to={roleHome[user.role]} onClick={() => setOpen(false)} className={navLinkClass}>Dashboard</NavLink>}
            {!user ? (
              <>
                <NavLink to="/login" onClick={() => setOpen(false)} className={navLinkClass}>Login</NavLink>
                <NavLink to="/register" onClick={() => setOpen(false)} className={navLinkClass}>Register</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/dashboard/profile" onClick={() => setOpen(false)} className={navLinkClass}>Profile</NavLink>
                <NavLink to="/dashboard/settings" onClick={() => setOpen(false)} className={navLinkClass}>Settings</NavLink>
                <span className="font-mono text-xs text-gold">{user.credits} credits</span>
                <button onClick={logout} className="text-left text-sm text-coral">Logout</button>
              </>
            )}
            <NavLink to="/developer-program" onClick={() => setOpen(false)} className="text-sm text-gold">Join as Developer</NavLink>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
