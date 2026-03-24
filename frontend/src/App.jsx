import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

// Pages
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Setting from './pages/Setting';
import MyRecipes from './pages/MyRecipes';
import RecipeDetail from './pages/RecipeDetail';
import MealPlan from './pages/MealPlanner';
import Pantry from './pages/Pantry';
import ShoppingList from './pages/ShoppingList';

import RecipeGenerator from './pages/RecipeGenerator';

function App() {
  return (
    <AuthProvider>
      <Router>
      <Routes>
        {/* Main Routes */}
        <Route path="/" element={<Dashboard />} />

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/setting" element={<Setting />} />
        <Route path="/recipes" element={<MyRecipes />} />
        <Route path="/recipes/:id" element={<RecipeDetail />} />
        <Route path="/meal-plan" element={<MealPlan />} />
        <Route path="/pantry" element={<Pantry />} />
        <Route path="/shopping-list" element={<ShoppingList />} />
        <Route path="/generate" element={<RecipeGenerator/>} />
        {/* Default redirect - must be last */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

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
