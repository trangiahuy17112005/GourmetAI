import { Suspense, lazy } from 'react';
import { useAuth } from '../context/auth-context';
import Dashboard from './Dashboard';

const LandingPage = lazy(() => import('./LandingPage'));

const FullPageSpinner = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#FFFBF5]">
    <div
      role="status"
      aria-label="Loading"
      className="h-8 w-8 animate-spin rounded-full border-4 border-orange-500 border-t-transparent"
    />
  </div>
);

/**
 * Home gate: authenticated users keep seeing the Dashboard at "/", while guests
 * get the public landing page. Keeping "/" unchanged preserves every existing
 * redirect after login/signup/OAuth and all Sidebar links.
 */
const HomeRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <FullPageSpinner />;
  }

  if (isAuthenticated) {
    return <Dashboard />;
  }

  return (
    <Suspense fallback={<FullPageSpinner />}>
      <LandingPage />
    </Suspense>
  );
};

export default HomeRoute;
