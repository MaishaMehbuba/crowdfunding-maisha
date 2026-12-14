import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import PrivateRoute from "./routes/PrivateRoute";
import RoleRoute from "./routes/RoleRoute";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import ExploreCampaigns from "./pages/ExploreCampaigns";
import CampaignDetails from "./pages/CampaignDetails";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Blog from "./pages/Blog";
import Help from "./pages/Help";
import Privacy from "./pages/Privacy";
import TechHub from "./pages/TechHub";
import CreatorToolkit from "./pages/CreatorToolkit";
import DeveloperProgram from "./pages/DeveloperProgram";
import DashboardHome from "./pages/dashboard/DashboardHome";
import Profile from "./pages/dashboard/Profile";
import Settings from "./pages/dashboard/Settings";

import SupporterHome from "./pages/dashboard/SupporterHome";
import MyContributions from "./pages/dashboard/MyContributions";
import PurchaseCredit from "./pages/dashboard/PurchaseCredit";
import SupporterPaymentHistory from "./pages/dashboard/SupporterPaymentHistory";

import CreatorHome from "./pages/dashboard/CreatorHome";
import AddCampaign from "./pages/dashboard/AddCampaign";
import MyCampaigns from "./pages/dashboard/MyCampaigns";
import Withdrawals from "./pages/dashboard/Withdrawals";
import CreatorPaymentHistory from "./pages/dashboard/CreatorPaymentHistory";
import Billing from "./pages/dashboard/Billing";

import AdminHome from "./pages/dashboard/AdminHome";
import ManageUsers from "./pages/dashboard/ManageUsers";
import ManageCampaigns from "./pages/dashboard/ManageCampaigns";
import WithdrawalRequests from "./pages/dashboard/WithdrawalRequests";
import Analytics from "./pages/dashboard/Analytics";
import Reports from "./pages/dashboard/Reports";

function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/explore" element={<ExploreCampaigns />} />
        <Route path="/campaign/:id" element={<CampaignDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/help" element={<Help />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/tech-hub" element={<TechHub />} />
        <Route path="/creator-toolkit" element={<CreatorToolkit />} />
        <Route path="/developer-program" element={<DeveloperProgram />} />
      </Route>

      <Route path="/dashboard" element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
        <Route index element={<DashboardHome />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />

        {/* Supporter */}
        <Route path="supporter-home" element={<RoleRoute roles={["Supporter"]}><SupporterHome /></RoleRoute>} />
        <Route path="explore-campaigns" element={<RoleRoute roles={["Supporter"]}><ExploreCampaigns /></RoleRoute>} />
        <Route path="my-contributions" element={<RoleRoute roles={["Supporter"]}><MyContributions /></RoleRoute>} />
        <Route path="purchase-credit" element={<RoleRoute roles={["Supporter"]}><PurchaseCredit /></RoleRoute>} />
        <Route path="payment-history" element={<RoleRoute roles={["Supporter"]}><SupporterPaymentHistory /></RoleRoute>} />

        {/* Creator */}
        <Route path="creator-home" element={<RoleRoute roles={["Creator"]}><CreatorHome /></RoleRoute>} />
        <Route path="add-campaign" element={<RoleRoute roles={["Creator"]}><AddCampaign /></RoleRoute>} />
        <Route path="my-campaigns" element={<RoleRoute roles={["Creator"]}><MyCampaigns /></RoleRoute>} />
        <Route path="withdrawals" element={<RoleRoute roles={["Creator"]}><Withdrawals /></RoleRoute>} />
        <Route path="creator-payment-history" element={<RoleRoute roles={["Creator"]}><CreatorPaymentHistory /></RoleRoute>} />
        <Route path="billing" element={<RoleRoute roles={["Creator"]}><Billing /></RoleRoute>} />

        {/* Admin */}
        <Route path="admin-home" element={<RoleRoute roles={["Admin"]}><AdminHome /></RoleRoute>} />
        <Route path="manage-users" element={<RoleRoute roles={["Admin"]}><ManageUsers /></RoleRoute>} />
        <Route path="manage-campaigns" element={<RoleRoute roles={["Admin"]}><ManageCampaigns /></RoleRoute>} />
        <Route path="withdrawal-requests" element={<RoleRoute roles={["Admin"]}><WithdrawalRequests /></RoleRoute>} />
        <Route path="analytics" element={<RoleRoute roles={["Admin"]}><Analytics /></RoleRoute>} />
        <Route path="reports" element={<RoleRoute roles={["Admin"]}><Reports /></RoleRoute>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
