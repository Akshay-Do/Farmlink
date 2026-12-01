import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { NavHashLink as Link } from 'react-router-hash-link';
import { FaBalanceScale, FaSignOutAlt } from 'react-icons/fa';

const ADMIN_EMAIL = 'admin@farmlink.co.ke';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  // Hide nav links on auth pages (Login / Signup)
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';

  // Check if user is currently logged in
  const storedUser = localStorage.getItem('user');
  const token = localStorage.getItem('token');

  let user = null;
  if (storedUser) {
    try {
      user = JSON.parse(storedUser);
    } catch (_) {
      user = null;
    }
  }

  const isLoggedIn = Boolean(token || user);
  const userEmail = (user?.email || '').trim().toLowerCase();
  const userRole = (user?.role || '').toUpperCase();
  const isAdmin = userEmail === ADMIN_EMAIL || userRole === 'ADMIN';

  // Sign out handler
  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <nav className="fl-header">
      <div className="fl-header-container">
        <div className="fl-logo-group" onClick={() => navigate('/')}>
          <div className="fl-logo-icon">
            <FaBalanceScale size={20} color="#ffffff" />
          </div>
          <span className="fl-logo-text">FarmLink</span>
        </div>

        {!isAuthPage && (
          <>
            <div className="fl-nav-links">
              <Link smooth to="/#platform-overview" className="fl-nav-link">
                Platform Overview
              </Link>
              <Link smooth to="/#how-it-works" className="fl-nav-link">
                How Aggregation Works
              </Link>
              <Link smooth to="/#impact" className="fl-nav-link">
                Impact
              </Link>
              <Link to="/marketplace" className="fl-nav-link">
                Wholesale Marketplace
              </Link>

              {/* Show Admin link for admin, or Farmer Portal link for Farmers */}
              {isLoggedIn && isAdmin && (
                <Link to="/admin" className="fl-nav-link">
                  Admin Statistics
                </Link>
              )}

              {isLoggedIn && !isAdmin && (
                <Link to="/farmer-portal" className="fl-nav-link">
                  Farmer Portal
                </Link>
              )}
            </div>

            <div className="fl-nav-auth">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="fl-btn-signout"
                >
                  <FaSignOutAlt size={16} /> Sign Out
                </button>
              ) : (
                <>
                  <Link to="/login" className="fl-btn-text">
                    <button type="button" className="fl-btn-text">
                      Sign In
                    </button>
                  </Link>
                  <Link to="/signup" className="fl-btn-primary">
                    <button type="button" className="fl-btn-primary">
                      Join as Farmer
                    </button>
                  </Link>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </nav>
  );
}