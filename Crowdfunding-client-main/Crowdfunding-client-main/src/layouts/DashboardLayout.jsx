import { useContext, useState } from "react";
import { NavLink, Outlet, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiHome, FiCompass, FiList, FiCreditCard, FiClock, FiPlusCircle, FiFolder, FiDollarSign, FiUsers, FiFlag, FiCheckSquare, FiUser, FiSettings, FiBarChart2, FiSun, FiMoon, FiChevronDown, FiLogOut } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import { ThemeContext } from "../context/ThemeContext";
import Footer from "../components/Footer";
import NotificationBell from "../components/NotificationBell";

const navByRole = {
  Supporter: [
    { to: "/dashboard/supporter-home", label: "Home", icon: FiHome },
    { to: "/dashboard/explore-campaigns", label: "Explore Campaigns", icon: FiCompass },
    { to: "/dashboard/my-contributions", label: "My Contributions", icon: FiList },
    { to: "/dashboard/purchase-credit", label: "Purchase Credit", icon: FiCreditCard },
    { to: "/dashboard/payment-history", label: "Payment History", icon: FiClock },
    { to: "/dashboard/profile", label: "Profile", icon: FiUser },
  ],
  Creator: [
    { to: "/dashboard/creator-home", label: "Home", icon: FiHome },
    { to: "/dashboard/add-campaign", label: "Add New Campaign", icon: FiPlusCircle },
    { to: "/dashboard/my-campaigns", label: "My Campaigns", icon: FiFolder },
    { to: "/dashboard/withdrawals", label: "Withdrawals", icon: FiDollarSign },
    { to: "/dashboard/creator-payment-history", label: "Payment History", icon: FiClock },
    { to: "/dashboard/billing", label: "Billing", icon: FiCreditCard },
    { to: "/dashboard/profile", label: "Profile", icon: FiUser },
  ],
  Admin: [
    { to: "/dashboard/admin-home", label: "Home", icon: FiHome },
    { to: "/dashboard/manage-users", label: "Manage Users", icon: FiUsers },
    { to: "/dashboard/manage-campaigns", label: "Manage Campaigns", icon: FiFolder },
    { to: "/dashboard/withdrawal-requests", label: "Withdrawal Requests", icon: FiCheckSquare },
    { to: "/dashboard/analytics", label: "Analytics", icon: FiBarChart2 },
    { to: "/dashboard/reports", label: "Reports", icon: FiFlag },
  ],
};

const DashboardLayout = () => {
  const { user, logout } = useContext(AuthContext);
  const { theme, toggleTheme } = useContext(ThemeContext);
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const links = navByRole[user?.role] || [];

  const sidebarContent = (
    <>
      <Link to="/" className="mb-8 flex items-center gap-2 font-display text-xl font-semibold text-paper">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-forest">F</span>
        Founded
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive ? "bg-gold text-forest font-semibold" : "text-paper/75 hover:bg-forest-light"}`
            }>
            <Icon size={16} /> {label}
          </NavLink>
        ))}
        <NavLink to="/dashboard/settings" onClick={() => setOpen(false)}
          className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${isActive ? "bg-gold text-forest font-semibold" : "text-paper/75 hover:bg-forest-light"}`}>
          <FiSettings size={16} /> Settings
        </NavLink>
      </nav>
      <Link to="/" className="mt-6 text-xs text-paper/40 hover:text-gold">← Back to site</Link>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-paper dark:bg-[#0B1712] transition-colors">
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-ink/10 bg-white/80 px-4 py-3 backdrop-blur dark:border-paper/10 dark:bg-forest/90 sm:px-5 md:px-8">
        <button className="text-ink dark:text-paper md:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><FiMenu size={22} /></button>
        <div className="hidden md:block" />
        <div className="flex items-center gap-3">
          <button onClick={toggleTheme} aria-label="Toggle dark mode" className="text-ink/70 dark:text-paper/70 hover:text-gold">
            {theme === "dark" ? <FiSun size={18} /> : <FiMoon size={18} />}
          </button>
          <span className="rounded-full border border-gold/50 bg-forest px-2.5 py-1 font-mono text-xs text-gold sm:px-3">{user?.credits}<span className="hidden sm:inline"> credits</span></span>
          <NotificationBell />
          <div className="relative">
            <button onClick={() => setProfileOpen((p) => !p)} className="flex items-center gap-2">
              <img src={user?.photoURL || "https://api.dicebear.com/7.x/thumbs/svg?seed=" + user?.email} alt="" className="h-9 w-9 rounded-full border border-gold/40 object-cover" />
              <div className="hidden text-right sm:block">
                <p className="text-xs uppercase tracking-wide text-gold-dark">{user?.role}</p>
                <p className="text-sm font-medium text-ink dark:text-paper">{user?.name}</p>
              </div>
              <FiChevronDown className="hidden text-ink/50 dark:text-paper/50 sm:block" size={14} />
            </button>
            <AnimatePresence>
              {profileOpen && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                  className="absolute right-0 mt-3 w-48 overflow-hidden rounded-lg border border-ink/10 dark:border-paper/10 bg-white dark:bg-forest-light shadow-xl">
                  <Link to="/dashboard/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-paper dark:hover:bg-forest"><FiUser size={14} /> Profile</Link>
                  <Link to="/dashboard/settings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-paper dark:hover:bg-forest"><FiSettings size={14} /> Settings</Link>
                  <button onClick={() => { setProfileOpen(false); logout(); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-coral hover:bg-paper dark:hover:bg-forest"><FiLogOut size={14} /> Logout</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 flex-col bg-forest px-4 py-6 text-paper md:flex">
          {sidebarContent}
        </aside>

        <AnimatePresence>
          {open && (
            <>
              <motion.button aria-label="Close menu" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/45 md:hidden" />
              <motion.aside
                initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "tween" }}
                className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-forest px-4 py-6 text-paper shadow-2xl md:hidden"
              >
                <button className="mb-4 self-end text-paper" onClick={() => setOpen(false)} aria-label="Close menu"><FiX size={22} /></button>
                {sidebarContent}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="min-w-0 flex-1 px-4 py-6 text-ink sm:px-5 md:px-8 md:py-8 dark:text-paper">
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default DashboardLayout;
