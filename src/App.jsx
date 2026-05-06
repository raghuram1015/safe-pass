import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

import AppLayout from '@/components/layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import Workers from '@/pages/Workers';
import WorkerProfile from '@/pages/WorkerProfile';
import VitalsMonitor from '@/pages/VitalsMonitor';
import HazardMap from '@/pages/HazardMap';
import Compliance from '@/pages/Compliance';
import QRAccess from '@/pages/QRAccess';
import Alerts from '@/pages/Alerts';
import Unauthorized from '@/pages/Unauthorized';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, user, isAuthenticated } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-sidebar">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-sidebar-foreground/20 border-t-primary rounded-full animate-spin"></div>
          <p className="text-sm text-sidebar-foreground/50 font-medium tracking-wide">SafePass Loading...</p>
        </div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  // Not authenticated → redirect to platform login
  if (!isAuthenticated) {
    navigateToLogin();
    return null;
  }

  // Authenticated but not admin → show unauthorized screen
  if (user?.role !== 'admin') {
    return <Unauthorized />;
  }

  // Admin user — render the full app
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/workers" element={<Workers />} />
        <Route path="/worker/:id" element={<WorkerProfile />} />
        <Route path="/vitals" element={<VitalsMonitor />} />
        <Route path="/hazard-map" element={<HazardMap />} />
        <Route path="/compliance" element={<Compliance />} />
        <Route path="/qr-scanner" element={<QRAccess />} />
        <Route path="/alerts" element={<Alerts />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App