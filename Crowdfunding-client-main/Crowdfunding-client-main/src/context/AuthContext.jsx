import { createContext, useEffect, useState, useCallback } from "react";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { auth } from "../firebase/firebase.config";
import axiosSecure from "../api/axios";

export const AuthContext = createContext(null);

const googleProvider = new GoogleAuthProvider();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // { name, email, photoURL, role, credits, plan, referralCode, isVerified, _id }
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem("access-token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await axiosSecure.get("/users/me");
      setUser(res.data);
    } catch {
      localStorage.removeItem("access-token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const register = async (payload) => {
    const res = await axiosSecure.post("/auth/register", payload);
    localStorage.setItem("access-token", res.data.token);
    await loadProfile();
    return res.data;
  };

  const login = async (email, password) => {
    const res = await axiosSecure.post("/auth/login", { email, password });
    localStorage.setItem("access-token", res.data.token);
    await loadProfile();
    return res.data;
  };

  const googleLogin = async (role = "Supporter") => {
    const result = await signInWithPopup(auth, googleProvider);
    const idToken = await result.user.getIdToken();
    const { displayName, email, photoURL } = result.user;
    const res = await axiosSecure.post("/auth/google", { idToken, name: displayName, email, photoURL, role });
    localStorage.setItem("access-token", res.data.token);
    await loadProfile();
    return res.data;
  };

  const logout = async () => {
    localStorage.removeItem("access-token");
    setUser(null);
    try { await axiosSecure.post("/auth/logout"); } catch { /* best-effort cookie/session cleanup */ }
    try { await signOut(auth); } catch { /* not a google session, ignore */ }
  };

  const refreshUser = () => loadProfile();

  return (
    <AuthContext.Provider value={{ user, loading, register, login, googleLogin, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};
