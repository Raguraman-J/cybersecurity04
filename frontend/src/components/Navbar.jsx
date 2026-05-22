import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import { ShieldCheck, LogOut, LogIn, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 w-full glass-panel border-b border-slate-900 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand/Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="bg-brand-600/10 p-2 rounded-lg border border-brand-500/20 group-hover:border-brand-500/40 transition-all duration-300">
            <ShieldCheck size={22} className="text-brand-400 group-hover:scale-105 transition-transform duration-300" />
          </div>
          <span className="font-extrabold text-lg tracking-wider bg-gradient-to-r from-brand-300 via-brand-100 to-indigo-200 bg-clip-text text-transparent">
            SECURE<span className="text-brand-400">AUTH</span>
          </span>
        </Link>

        {/* Navigation Action Buttons */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              {/* User Profile Pill */}
              <div className="hidden sm:flex items-center gap-2 bg-slate-900/50 px-3.5 py-1.5 rounded-full border border-slate-800 text-xs text-slate-300 font-medium">
                <UserCheck size={14} className="text-emerald-400" />
                <span>{user.name}</span>
                <span className="text-[10px] bg-brand-500/10 text-brand-400 px-2 py-0.5 rounded-full uppercase border border-brand-500/20">
                  {user.role}
                </span>
              </div>
              
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 border border-rose-500/20 hover:border-rose-500/40 text-xs font-semibold px-4 py-2 rounded-lg transition-all duration-200 cursor-pointer"
              >
                <LogOut size={14} />
                <span className="hidden xs:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="flex items-center gap-1.5 hover:text-brand-300 text-xs font-semibold px-3 py-2 text-slate-300 transition-colors"
              >
                <LogIn size={14} />
                Login
              </Link>
              <Link
                to="/register"
                className="bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold px-4 py-2 rounded-lg border border-brand-500/30 hover:shadow-lg hover:shadow-brand-500/20 transition-all duration-200"
              >
                Register
              </Link>
            </div>
          )}
        </div>

      </div>
    </nav>
  );
};

export default Navbar;
