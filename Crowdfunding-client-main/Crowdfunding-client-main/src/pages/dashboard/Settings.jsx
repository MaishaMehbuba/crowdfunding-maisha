import { useContext, useState } from "react";
import toast from "react-hot-toast";
import { ThemeContext } from "../../context/ThemeContext";
import { AuthContext } from "../../context/AuthContext";

const Settings = () => {
  const { theme, toggleTheme } = useContext(ThemeContext);
  const { logout } = useContext(AuthContext);
  const [notifyEmail, setNotifyEmail] = useState(true);

  const onDeactivate = () => {
    if (confirm("This is a demo action — it will just log you out. Continue?")) {
      toast("Account deactivation is a demo action in this build.", { icon: "ℹ️" });
      logout();
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-muted">Manage your appearance and notification preferences.</p>
      </div>

      <div className="surface rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold">Appearance</h2>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="font-medium">Dark mode</p>
            <p className="text-sm text-muted">Switch between light and dark themes.</p>
          </div>
          <button onClick={toggleTheme}
            className={`relative h-7 w-14 rounded-full transition ${theme === "dark" ? "bg-gold" : "bg-ink/20"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${theme === "dark" ? "left-8" : "left-1"}`} />
          </button>
        </div>
      </div>

      <div className="surface rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold">Notifications</h2>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="font-medium">Email me about pledge activity</p>
            <p className="text-sm text-muted">Approvals, rejections, and campaign status updates.</p>
          </div>
          <button onClick={() => setNotifyEmail((v) => !v)}
            className={`relative h-7 w-14 rounded-full transition ${notifyEmail ? "bg-gold" : "bg-ink/20"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${notifyEmail ? "left-8" : "left-1"}`} />
          </button>
        </div>
      </div>

      <div className="surface rounded-xl border-coral/30 p-6">
        <h2 className="font-display text-lg font-semibold text-coral">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">Sign out of your account on this device.</p>
        <button onClick={onDeactivate} className="mt-4 rounded-full border border-coral/40 px-5 py-2 text-sm text-coral hover:bg-coral/10">
          Log out
        </button>
      </div>
    </div>
  );
};

export default Settings;
