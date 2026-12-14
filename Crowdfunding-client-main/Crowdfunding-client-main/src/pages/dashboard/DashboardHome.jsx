import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";

// Redirects /dashboard -> the correct role-based home
const DashboardHome = () => {
  const { user } = useContext(AuthContext);
  const map = { Supporter: "/dashboard/supporter-home", Creator: "/dashboard/creator-home", Admin: "/dashboard/admin-home" };
  return <Navigate to={map[user?.role] || "/"} replace />;
};

export default DashboardHome;
