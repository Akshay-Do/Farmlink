import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FaArrowRight, FaLock, FaUser } from 'react-icons/fa';
import API from '../services/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await API.post('/auth/login', credentials);
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      if (response.data.user?.role === 'FARMER') {
        navigate('/farmer-portal');
      } else if (response.data.user?.role === 'ADMIN') {
        navigate('/admin');
      } 
      else {
        navigate('/marketplace');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lp-page">
      <main className="lp-container">
        <div className="lp-card">
          <div className="lp-header">
            <h1 className="lp-title">Welcome Back</h1>
            <p className="lp-subtitle">Sign in to manage your pooled harvests</p>
          </div>

          {error && <div style={{ color: '#dc2626', marginBottom: '16px', fontSize: '14px', textAlign: 'center' }}>{error}</div>}

          <form onSubmit={handleSubmit} className="lp-form">
            <div className="lp-field">
              <label className="lp-label">Email Address</label>
              <div className="lp-input-wrapper">
                <FaUser className="lp-input-icon" />
                <input
                  type="email"
                  name="email"
                  placeholder="farmer@example.com"
                  className="lp-input"
                  value={credentials.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="lp-field">
              <div className="lp-label-row">
                <label className="lp-label">Password</label>
              </div>
              <div className="lp-input-wrapper">
                <FaLock className="lp-input-icon" />
                <input
                  type="password"
                  name="password"
                  placeholder="Enter your password"
                  className="lp-input"
                  value={credentials.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <button type="submit" className="lp-submit-btn" disabled={loading}>
              {loading ? 'Authenticating...' : 'Sign In to Portal'} <FaArrowRight size={14} />
            </button>
          </form>

          <p className="lp-footer-prompt">
            Don't have an account?{' '}
            <Link to="/signup" className="lp-signup-link">
              Register as Farmer
            </Link>
          </p>
        </div>
      </main>

      <footer className="lp-footer">
        © 2026 FarmLink Agro Logistics Technologies Ltd. All Rights Reserved.
      </footer>
    </div>
  );
}