import { useContext, useEffect, useRef, useState } from "react";
import { FiBell } from "react-icons/fi";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import axiosSecure from "../api/axios";
import { AuthContext } from "../context/AuthContext";
import { io } from "socket.io-client";

const NotificationBell = () => {
  const { user } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef(null);

  useEffect(() => {
    if (!user?.email) return;
    axiosSecure.get(`/notifications?email=${user.email}`).then((res) => setItems(res.data)).catch(() => {});
  }, [user?.email, open]);

  useEffect(() => {
    if (!user?.email) return undefined;
    const socket = io(import.meta.env.VITE_API_URL || "http://localhost:5000", { transports: ["websocket", "polling"] });
    socket.on("notification:new", (notification) => {
      if (notification.toEmail === user.email) setItems((current) => [notification, ...current]);
    });
    return () => socket.disconnect();
  }, [user?.email]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("click", onClickOutside);
    return () => document.removeEventListener("click", onClickOutside);
  }, []);

  const unread = items.length;

  return (
    <div className="relative" ref={ref}>
      <button onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className="relative text-paper/80 hover:text-gold" aria-label="Notifications">
        <FiBell size={20} />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-coral text-[10px] text-paper">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute right-0 mt-3 w-80 rounded-lg border border-gold/20 bg-forest-light p-2 shadow-xl"
          >
            {items.length === 0 && <p className="p-4 text-sm text-paper/50">No notifications yet.</p>}
            {items.map((n) => (
              <Link key={n._id} to={n.actionRoute} onClick={() => setOpen(false)}
                className="block rounded-md p-3 text-sm text-paper/80 hover:bg-forest">
                <p>{n.message}</p>
                <span className="font-mono text-[11px] text-gold/70">{new Date(n.time).toLocaleString()}</span>
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
