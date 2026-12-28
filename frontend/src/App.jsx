import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

// Pages
import HomeRoute from './pages/HomeRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import OAuthCallback from './pages/OAuthCallback';
import Setting from './pages/Setting';
import MyRecipes from './pages/MyRecipes';
import RecipeDetail from './pages/RecipeDetail';
import MealPlan from './pages/MealPlanner';
import Pantry from './pages/Pantry';
import ShoppingList from './pages/ShoppingList';
import Community from './pages/Community';
import CommunityPost from './pages/CommunityPost';
import CookProfile from './pages/CookProfile';
import Notifications from './pages/Notifications';
import Messages from './pages/Messages';
import ChatWidget from './components/community/ChatWidget';
import ProtectedRoute from './components/ProtectedRoute';
import AppTopbar from './components/AppTopbar';

import RecipeGenerator from './pages/RecipeGenerator';

const LandingPage = lazy(() => import('./pages/LandingPage'));

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppTopbar />
        <Routes>
          {/* Main Route: landing for guests, Dashboard for signed-in users */}
          <Route path="/" element={<HomeRoute />} />
          <Route
            path="/landing"
            element={
              <Suspense fallback={<div className="min-h-screen bg-[#FFFBF5]" />}>
                <LandingPage />
              </Suspense>
            }
          />

          {/* Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/auth/callback" element={<OAuthCallback />} />
          <Route
            path="/setting"
            element={
              <ProtectedRoute>
                <Setting />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recipes"
            element={
              <ProtectedRoute>
                <MyRecipes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recipes/:id"
            element={
              <ProtectedRoute>
                <RecipeDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meal-plan"
            element={
              <ProtectedRoute>
                <MealPlan />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pantry"
            element={
              <ProtectedRoute>
                <Pantry />
              </ProtectedRoute>
            }
          />
          <Route
            path="/shopping-list"
            element={
              <ProtectedRoute>
                <ShoppingList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/generate"
            element={
              <ProtectedRoute>
                <RecipeGenerator />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community"
            element={
              <ProtectedRoute>
                <Community />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/posts/:id"
            element={
              <ProtectedRoute>
                <CommunityPost />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/cooks/:id"
            element={
              <ProtectedRoute>
                <CookProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/messages"
            element={
              <ProtectedRoute>
                <Messages />
              </ProtectedRoute>
            }
          />
          {/* Default redirect - must be last */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <ChatWidget />

        {/* Toast Notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#fff',
              color: '#111827',
              border: '1px solid #e5e7eb',
              borderRadius: '0.5rem',
            },
            success: {
              iconTheme: {
                primary: '#10b981',
                secondary: '#fff',
              },
            },
            error: {
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </Router>
    </AuthProvider>
  );
}

export default App;
