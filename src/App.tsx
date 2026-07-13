import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './components/AuthContext';
import { ThemeProvider } from './components/ThemeContext';
import Navbar from './components/Navbar';
import VideoBackground from './components/VideoBackground';
import AmbientBackground from './components/AmbientBackground';
import MouseGlow from './components/MouseGlow';
import HeroSection from './components/HeroSection';
import FeaturesSection from './components/FeaturesSection';
import ContactSection from './components/ContactSection';

// Lazy-loaded route components for code splitting
const SignInPage = lazy(() => import('./components/SignInPage'));
const DashboardPage = lazy(() => import('./components/DashboardPage'));

function LandingPage() {
  return (
    <>
      <VideoBackground />
      <AmbientBackground />
      <MouseGlow />
      <Navbar />
      <main className="relative">
        <HeroSection />
        <FeaturesSection />
        <ContactSection />
      </main>
    </>
  );
}

function PageLoader() {
  return (
    <div className="relative min-h-screen w-full bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        <p className="text-sm text-gray-500" style={{ fontFamily: 'Inter, sans-serif' }}>
          Loading...
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <div className="relative min-h-screen w-full overflow-x-hidden bg-background text-foreground">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/signup"
            element={
              <Suspense fallback={<PageLoader />}>
                <SignInPage />
              </Suspense>
            }
          />
          <Route
            path="/dashboard"
            element={
              <Suspense fallback={<PageLoader />}>
                <DashboardPage />
              </Suspense>
            }
          />
        </Routes>
      </div>
    </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
