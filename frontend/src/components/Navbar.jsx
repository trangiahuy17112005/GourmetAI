import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
    ChefHat, 
    LayoutDashboard, 
    PackageOpen, 
    Sparkles, 
    BookOpen, 
    CalendarCheck, 
    ShoppingBasket, 
    Settings, 
    LogOut 
} from 'lucide-react';

const Navbar = () => {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-24">
                    {/* Logo */}
                    <Link to="/dashboard" className="flex items-center gap-4 text-2xl font-bold text-gray-900">
                        <img src="/GourmetAI.png" alt="GourmetAI" className="w-50 h-30" />
                        
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center gap-1">
                        <NavLink to="/dashboard" icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" />
                        <NavLink to="/pantry" icon={<PackageOpen className="w-4 h-4" />} label="Pantry" />
                        <NavLink to="/generate" icon={<Sparkles className="w-4 h-4" />} label="Generate" />
                        <NavLink to="/recipes" icon={<BookOpen className="w-4 h-4" />} label="Recipes" />
                        <NavLink to="/meal-plan" icon={<CalendarCheck className="w-4 h-4" />} label="Meal Plan" />
                        <NavLink to="/shopping-list" icon={<ShoppingBasket className="w-4 h-4" />} label="Shopping" />
                    </div>

                    {/* User Menu */}
                    <div className="flex items-center gap-3">
                        <Link
                            to="/settings"
                            className="p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
                        >
                            <Settings className="w-5 h-5" />
                        </Link>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
                        >
                            <LogOut className="w-4 h-4" />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

const NavLink = ({ to, icon, label }) => {
    return (
        <Link
            to={to}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
        >
            {icon}
            <span>{label}</span>
        </Link>
    );
};

export default Navbar;