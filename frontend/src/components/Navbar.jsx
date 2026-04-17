import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState, useEffect, useRef } from 'react';


import { 
    LayoutDashboard, 
    PackageOpen, 
    Sparkles, 
    BookOpen, 
    CalendarCheck, 
    ShoppingBasket, 
    Settings, 
    LogOut,
    ChevronDown,
    UserCircle2
} from 'lucide-react';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);
    const displayName =
        user?.name?.trim() ||
        user?.full_name?.trim() ||
        user?.username?.trim() ||
        user?.email?.split('@')?.[0]?.trim() ||
        'Guest';
    const displayEmail = user?.email || 'user@example.com';
    const initial = (displayName.charAt(0) || 'G').toUpperCase();


    const handleLogout = () => {
      logout();
      navigate('/login');
      setIsDropdownOpen(false);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    

    return (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-24">
                    {/* Logo */}
                    <Link to="/dashboard" className="flex items-center gap-4 text-2xl font-bold text-gray-900">
                        <img src="/GourmetAI.png" alt="GourmetAI" className="w-75 h-23" />
                        
                    </Link>

                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center gap-1">
                        {user && (
                            <>
                                <NavLink to="/dashboard" icon={<LayoutDashboard className="w-4 h-4" />} label="Dashboard" />
                                <NavLink to="/pantry" icon={<PackageOpen className="w-4 h-4" />} label="Pantry" />
                                <NavLink to="/generate" icon={<Sparkles className="w-4 h-4" />} label="Generate" />
                                <NavLink to="/recipes" icon={<BookOpen className="w-4 h-4" />} label="Recipes" />
                                <NavLink to="/meal-plan" icon={<CalendarCheck className="w-4 h-4" />} label="Meal Plan" />
                                <NavLink to="/shopping-list" icon={<ShoppingBasket className="w-4 h-4" />} label="Shopping" />
                            </>
                        )}
                    </div>

                    {/* User Actions */}
                    <div className="flex items-center gap-3">
                        {user ? (
                            <>
                                <Link
                                    to="/setting"
                                    className="hidden sm:inline-flex p-2 text-gray-600 hover:text-orange-600 hover:bg-orange-100 rounded-lg transition-colors"
                                >
                                    <Settings className="w-5 h-5" />
                                </Link>
                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        onClick={() => setIsDropdownOpen((prev) => !prev)}
                                        className="flex items-center gap-2 px-2 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-semibold text-sm">
                                            {initial}
                                        </div>
                                        <span className="hidden sm:inline font-medium">{displayName}</span>
                                        <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {isDropdownOpen && (
                                        <div className="absolute right-0 mt-2 w-72 bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">
                                            <div className="px-4 py-4 flex items-center gap-3 bg-gray-50/80">
                                                <div className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center font-semibold">
                                                    {initial}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-semibold text-gray-900 truncate">{displayName}</p>
                                                    <p className="text-xs text-gray-500 truncate">{displayEmail}</p>
                                                </div>
                                            </div>
                                            <div className="p-2">
                                                <Link
                                                    to="/setting"
                                                    onClick={() => setIsDropdownOpen(false)}
                                                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                                                >
                                                    <UserCircle2 className="w-4 h-4" />
                                                    Account settings
                                                </Link>
                                                <button
                                                    onClick={handleLogout}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                >
                                                    <LogOut className="w-4 h-4" />
                                                    Logout
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:border-orange-300 hover:text-orange-600 hover:bg-orange-50 transition-colors"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/signup"
                                    className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 transition-colors"
                                >
                                    Sign up
                                </Link>
                            </>
                        )}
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