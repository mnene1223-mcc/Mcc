/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import WelcomePage from "./pages/WelcomePage";
import UnifiedAuthPage from "./pages/UnifiedAuthPage";
import RegisterRedirect from "./pages/RegisterRedirect";
import OnboardingPage from "./pages/OnboardingPage";
import HomePage from "./pages/HomePage";
import ChatsPage from "./pages/ChatsPage";
import MePage from "./pages/MePage";
import UserDetailPage from "./pages/UserDetailPage";
import EditProfilePage from "./pages/EditProfilePage";
import SettingsPage from "./pages/SettingsPage";
import BlockedListPage from "./pages/BlockedListPage";
import BindAccountPage from "./pages/BindAccountPage";
import CustomerSupportPage from "./pages/CustomerSupportPage";
import IncomePage from "./pages/IncomePage";
import DiamondHistoryPage from "./pages/DiamondHistoryPage";
import RechargePage from "./pages/RechargePage";
import CoinHistoryPage from "./pages/CoinHistoryPage";
import CoinSellersPage from "./pages/CoinSellersPage";
import TaskCenterPage from "./pages/TaskCenterPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicyPage";
import VerifyIdentityPage from "./pages/VerifyIdentityPage";

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background font-body antialiased selection:bg-[#00A2FF]/20 select-none overflow-x-hidden">
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<UnifiedAuthPage />} />
          <Route path="/register" element={<RegisterRedirect />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/chats" element={<ChatsPage />} />
          <Route path="/profile" element={<MePage />} />
          <Route path="/edit-profile" element={<EditProfilePage />} />
          <Route path="/income" element={<IncomePage />} />
          <Route path="/income/history" element={<DiamondHistoryPage />} />
          <Route path="/recharge" element={<RechargePage />} />
          <Route path="/recharge/history" element={<CoinHistoryPage />} />
          <Route path="/recharge/sellers" element={<CoinSellersPage />} />
          <Route path="/task-center" element={<TaskCenterPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/verify-identity" element={<VerifyIdentityPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/blocked" element={<BlockedListPage />} />
          <Route path="/settings/bind-account" element={<BindAccountPage />} />
          <Route path="/users/:userId" element={<UserDetailPage />} />
          <Route path="/support" element={<CustomerSupportPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}
