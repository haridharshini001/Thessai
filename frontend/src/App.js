
import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { ThemeProvider } from "@/lib/ThemeProvider";
import { Navbar } from "@/components/Navbar";
import { ChatBot } from "@/components/ChatBot";
import LandingPage from "@/pages/LandingPage";
import RouteComparison from "@/pages/RouteComparison";
import { Toaster } from "sonner";
import { useEffect } from "react";
import DestinationSuggestions from "@/pages/DestinationSuggestions";
import CarbonTracker from "@/pages/CarbonTracker";
import MapExplorer from "@/pages/MapExplorer";
import { SimpleNavigation } from "@/pages/SimpleNavigation";
import { AdvancedRouting } from "@/pages/AdvancedRouting";
import { RoutePage } from "@/pages/RoutePage";
import UserLogin from "@/components/Auth/UserLogin";
import AdminLogin from "@/components/Auth/AdminLogin";
import AdminDashboard from "@/components/Auth/AdminDashboard";
import SuperAdminMain from "@/pages/superadmin/SuperAdminMain";
import SuperAdminLogin from "@/components/Auth/SuperAdminLogin";
import UserProfile from "@/components/Auth/UserProfile";
import OnboardingPage from "@/components/Auth/OnboardingPage";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import ExploreTrips from "@/pages/packages/ExploreTrips";
import TripDetails from "@/pages/packages/TripDetails";
import AdminTrips from "@/pages/packages/AdminTrips";
import CreateTrip from "@/pages/packages/CreateTrip";
import AdminBookings from "@/pages/packages/AdminBookings";
import AdminPassengers from "@/pages/packages/AdminPassengers";
import AdminBroadcast from "@/pages/packages/AdminBroadcast";
import Notifications from "@/pages/packages/Notifications";
import OrganizerLogin from "@/components/organiser/Organiserlogin";

function MainContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isAdminArea =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/super-admin');
  const isAdminOrOrganizer = currentUser && (
    currentUser.role === 'admin' ||
    currentUser.role === 'superadmin'
  );
  const suppressNavbar = isAdminArea || (location.pathname === '/notifications' && isAdminOrOrganizer);

  useEffect(() => {
    if (!currentUser) {
      if (location.pathname === '/onboarding') navigate('/login');
    } else {
      if (!currentUser.onboarding_completed) {
        const allowedPaths = ['/onboarding', '/login'];
        const isAllowed = allowedPaths.includes(location.pathname) || isAdminArea;
        if (!isAllowed) navigate('/onboarding');
      } else {
        if (location.pathname === '/onboarding') navigate('/');
      }
    }
  }, [currentUser, location.pathname, navigate, isAdminArea]);

  return (
    <div className="min-h-screen premium-bg text-foreground font-dm-sans">
      {!suppressNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<UserLogin />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/super-admin/login" element={<SuperAdminLogin />} />
        <Route path="/super-admin/dashboard" element={<SuperAdminMain />} />
        <Route path="/profile" element={<UserProfile />} />
        <Route path="/navigation" element={<SimpleNavigation />} />
        <Route path="/advanced-routing" element={<AdvancedRouting />} />
        <Route path="/route-comparison" element={<RouteComparison />} />
        <Route path="/routes" element={<RoutePage />} />
        <Route path="/organizer/login" element={<OrganizerLogin />} />
        <Route path="/destinations" element={<DestinationSuggestions />} />
        <Route path="/carbon" element={<CarbonTracker />} />
        <Route path="/map-explorer" element={<MapExplorer />} />
        <Route path="/trips" element={<ExploreTrips />} />
        <Route path="/trips/:tripId" element={<TripDetails />} />
        <Route path="/admin/trips" element={<AdminTrips />} />
        <Route path="/admin/create-trip" element={<CreateTrip />} />
        <Route path="/admin/bookings" element={<AdminBookings />} />
        <Route path="/admin/passengers" element={<AdminPassengers />} />
        <Route path="/admin/broadcast" element={<AdminBroadcast />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/admin/notifications" element={<Notifications />} />
        <Route path="/super-admin/notifications" element={<SuperAdminMain />} />
      </Routes>
      {!suppressNavbar && <ChatBot />}
      <Toaster position="top-right" theme="dark" richColors />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <MainContent />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
export default App;
