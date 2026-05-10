import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { AuthProvider, useAuth } from "./lib/auth";
import { ThemeProvider } from "./components/ThemeProvider";
import { Layout } from "./components/Layout";
import { Toaster } from "@/components/ui/sonner";

// Pages (to be implemented)
import DashboardPage from "./pages/Dashboard";
import CampaignsPage from "./pages/Campaigns";
import DrawsPage from "./pages/Draws";
import ParticipantsPage from "./pages/Participants";
import AuditPage from "./pages/Audit";
import PaymentsPage from "./pages/Payments";
import ReportsPage from "./pages/Reports";
import SettingsPage from "./pages/Settings";
import UsersPage from "./pages/Users";
import TenantsPage from "./pages/Tenants";
import LandingPage from "./pages/Landing";
import LoginPage from "./pages/Login";
import PublicEntryPage from "./pages/PublicEntry";
import ProfilePage from "./pages/Profile";

const ProtectedRoute: React.FC<{ children: React.ReactNode, allowedRoles?: string[] }> = ({ children, allowedRoles }) => {
  const { user, loading, userRole, hasRole } = useAuth();

  if (loading) return (
    <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );
  
  if (!user) return <Navigate to="/login" />;

  if (allowedRoles && !hasRole(allowedRoles)) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[600px] text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-rose-50 flex items-center justify-center">
            <ShieldAlert className="w-10 h-10 text-rose-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Access Restricted</h1>
          <p className="text-slate-500 max-w-sm">
            Your current account role ({userRole?.replace("_", " ")}) does not have permission to view this section. 
            Contact your administrator if you believe this is an error.
          </p>
          <Navigate to="/" />
        </div>
      </Layout>
    );
  }

  return <Layout>{children}</Layout>;
};

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <Routes>
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/enter/:campaignId" element={<PublicEntryPage />} />
            <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/campaigns" element={<ProtectedRoute><CampaignsPage /></ProtectedRoute>} />
            <Route path="/draws" element={<ProtectedRoute><DrawsPage /></ProtectedRoute>} />
            <Route path="/participants" element={<ProtectedRoute><ParticipantsPage /></ProtectedRoute>} />
            <Route path="/audit" element={<ProtectedRoute allowedRoles={["super_admin", "tenant_service_admin", "tenant_compliance_officer", "tenant_account_admin"]}><AuditPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute allowedRoles={["super_admin", "tenant_admin"]}><SettingsPage /></ProtectedRoute>} />
            <Route path="/payments" element={<ProtectedRoute allowedRoles={["super_admin", "tenant_admin", "tenant_account_admin"]}><PaymentsPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute allowedRoles={["super_admin", "tenant_admin", "tenant_compliance_officer", "tenant_account_admin"]}><ReportsPage /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute allowedRoles={["super_admin", "tenant_admin"]}><UsersPage /></ProtectedRoute>} />
            <Route path="/tenants" element={<ProtectedRoute allowedRoles={["super_admin", "tenant_service_admin"]}><TenantsPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
        <Toaster />
      </ThemeProvider>
    </AuthProvider>
  );
}
