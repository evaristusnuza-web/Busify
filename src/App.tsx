import React from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { AppProvider, useApp } from './state/app';
import { ToastProvider } from './state/toast';
import AppShell from './components/AppShell';
import Splash from './pages/Splash';
import Onboarding from './pages/Onboarding';
import { Login, Register, Verify, Forgot } from './pages/auth';
import Home from './pages/Home';
import Search from './pages/Search';
import Agencies from './pages/Agencies';
import AgencyPage from './pages/Agency';
import TripPage from './pages/Trip';
import Passengers from './pages/Passengers';
import Checkout from './pages/Checkout';
import Tickets from './pages/Tickets';
import TicketPage from './pages/Ticket';
import { Tracking, TrackingDetail } from './pages/Tracking';
import Nearby from './pages/Nearby';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import ListAgency from './pages/ListAgency';
import { EmptyState, Spinner } from './components/ui';
import { MapPin } from 'lucide-react';

function NotFound() {
  const nav = useNavigate();
  return (
    <div className="pt-16">
      <EmptyState icon={<MapPin size={26} />} title="Lost in transit" text="This page doesn't exist. Let's get you back on route." action="Go home" onAction={() => nav('/')} />
    </div>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { ready } = useApp();
  if (!ready) return (
    <div className="app-bg grid h-dvh place-items-center">
      <div className="app-column items-center justify-center hero-gradient texture-waves">
        <img src="/logo.png" className="h-20 w-20 animate-pulse object-contain" alt="Busify" />
        <Spinner className="!py-4 [&>svg]:text-white/60" />
      </div>
    </div>
  );
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppProvider>
        <ToastProvider>
          <Gate>
            <Routes>
              <Route path="/splash" element={<Splash />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/verify" element={<Verify />} />
              <Route path="/forgot" element={<Forgot />} />
              <Route element={<AppShell />}>
                <Route path="/" element={<Home />} />
                <Route path="/search" element={<Search />} />
                <Route path="/agencies" element={<Agencies />} />
                <Route path="/agencies/:slug" element={<AgencyPage />} />
                <Route path="/trip/:id" element={<TripPage />} />
                <Route path="/book/:tripId/passengers" element={<Passengers />} />
                <Route path="/checkout/:bookingId" element={<Checkout />} />
                <Route path="/tickets" element={<Tickets />} />
                <Route path="/ticket/:id" element={<TicketPage />} />
                <Route path="/tracking" element={<Tracking />} />
                <Route path="/tracking/:bookingId" element={<TrackingDetail />} />
                <Route path="/nearby" element={<Nearby />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/list-agency" element={<ListAgency />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </Gate>
        </ToastProvider>
      </AppProvider>
    </BrowserRouter>
  );
}
