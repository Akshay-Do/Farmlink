import React, { useState } from 'react';
import { 
  FaArrowRight, 
  FaChartLine,  
  FaMoneyBillWave, 
} from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';

export default function SignUpPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await API.post('/auth/register', {
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        email: formData.email,
        password: formData.password,
        role: 'FARMER'
      });

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      navigate('/farmer-portal');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="su-page">
      <main className="su-container">
        <div className="su-grid">
          <div className="su-form-card">
            <h1 className="su-title">Create your FarmLink Account</h1>
            <p className="su-subtitle">
              Sign up to join over 4,800+ registered producers accessing direct wholesale aggregation contracts and guaranteed pickups.
            </p>

            {error && <div style={{ color: '#dc2626', marginBottom: '16px', fontSize: '14px' }}>{error}</div>}

            <form onSubmit={handleSubmit} className="su-form">
              <div className="su-row">
                <div className="su-field">
                  <label className="su-label">Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    placeholder="e.g. John Mwangi"
                    className="su-input"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="su-field">
                  <label className="su-label">Phone Number *</label>
                  <input
                    type="text"
                    name="phoneNumber"
                    placeholder="e.g. +254 712 345 678"
                    className="su-input"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="su-field">
                <label className="su-label">Email Address *</label>
                <input
                  type="email"
                  name="email"
                  placeholder="e.g. john@example.com"
                  className="su-input"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="su-row">
                <div className="su-field">
                  <label className="su-label">Password *</label>
                  <input
                    type="password"
                    name="password"
                    placeholder="Create a strong password"
                    className="su-input"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="su-field">
                  <label className="su-label">Confirm Password *</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    className="su-input"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="su-submit-btn" disabled={loading}>
                {loading ? 'Creating Account...' : 'Create Account'} <FaArrowRight size={14} />
              </button>
            </form>

            <p className="su-login-prompt">
              Already have an account?{' '}
              <Link to="/login" className="su-login-link">
                <button className="su-link-btn">
                    Sign In
                </button>
              </Link>
            </p>
          </div>

          <div className="su-sidebar">
            <div className="su-privilege-card">
              <span className="su-badge-tag">MEMBER PRIVILEGES</span>
              <h2 className="su-priv-title">Why Join FarmLink?</h2>
              <p className="su-priv-sub">Empowering smallholders with institutional grade off-take power.</p>

              <div className="su-priv-list">
                <div className="su-priv-item">
                  <div className="su-priv-icon"><FaChartLine color="#34d399" /></div>
                  <div>
                    <h4>+30% to +45% Higher Prices</h4>
                    <p>Bypass predatory brokers through direct containerized commercial contracts.</p>
                  </div>
                </div>

                <div className="su-priv-item">
                  <div className="su-priv-icon"><FaMoneyBillWave color="#34d399" /></div>
                  <div>
                    <h4>Instant Cashless Payouts</h4>
                    <p>M-Pesa or bank transfer triggered within 15 minutes of electronic weighbridge logging.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="su-banner-card">
              <p className="su-banner-title">400+ Smallholders Connected</p>
              <p className="su-banner-sub">Over 18,500 Metric Tons aggregated in 2026</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="su-footer">
        © 2026 FarmLink Agro Logistics Technologies Ltd. All Rights Reserved.
      </footer>
    </div>
  );
}