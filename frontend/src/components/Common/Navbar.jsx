import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

const Navbar = () => {
  const { isAuthenticated, user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-md shadow-brand-100 group-hover:scale-105 transition-transform duration-200">
                <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                  <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
                </svg>
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900 group-hover:text-brand-700 transition-colors">
                Smart<span className="text-brand-600">Clinic</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <>
                <span className="hidden md:inline text-sm text-slate-500 font-medium">
                  Welcome, <span className="text-slate-800 font-semibold">{user.name}</span>
                </span>
                
                {user.role === 'doctor' ? (
                  <>
                    <Link
                      to="/doctor-dashboard"
                      className="text-slate-600 hover:text-brand-600 font-medium text-sm transition-colors"
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/analytics"
                      className="text-slate-600 hover:text-brand-600 font-medium text-sm transition-colors"
                    >
                      Analytics
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/patient-dashboard"
                      className="text-slate-600 hover:text-brand-600 font-medium text-sm transition-colors"
                    >
                      My Dashboard
                    </Link>
                    <Link
                      to="/tracker"
                      className="text-slate-600 hover:text-brand-600 font-medium text-sm transition-colors"
                    >
                      Live Tracker
                    </Link>
                  </>
                )}

                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all shadow-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/tracker"
                  className="text-slate-600 hover:text-brand-600 font-medium text-sm transition-colors"
                >
                  Track Queue
                </Link>
                <Link
                  to="/login"
                  className="text-slate-600 hover:text-brand-600 font-medium text-sm transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm shadow-brand-100 hover-lift"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
