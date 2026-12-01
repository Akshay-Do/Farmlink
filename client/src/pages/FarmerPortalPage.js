import React, { useState, useEffect } from 'react';
import { 
  FaPlus, 
  FaWeightHanging, 
  FaWallet, 
  FaTruck, 
  FaCheckCircle, 
  FaClock,
  FaExclamationCircle,
  FaShoppingBag
} from 'react-icons/fa';
import { Link } from 'react-router-dom';
import API from '../services/api';

export default function FarmerPortalPage() {
  const [farmerPledges, setFarmerPledges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const storedUser = localStorage.getItem('user');
  const user = storedUser ? JSON.parse(storedUser) : {};
  const userName = user.fullName || user.name || 'Farmer';

  useEffect(() => {
    const fetchPledges = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await API.get('/pledges');
        
        const pledgesData = Array.isArray(response.data) 
          ? response.data 
          : (response.data.pledges || []);
          
        setFarmerPledges(pledgesData);
      } catch (err) {
        console.error('Error fetching farmer pledges:', err);
        setError(err.response?.data?.message || 'Failed to load harvest pledges.');
      } finally {
        setLoading(false);
      }
    };

    fetchPledges();
  }, []);

  const getQty = (p) => Number(p.quantityKg || p.quantity || p.pledgedKg || 0);

  const getPrice = (p) => {
    return Number(
      p.pool?.unitPriceNum || 
      p.pool?.pricePerKg || 
      p.unitPriceNum || 
      p.pricePerKg || 
      0
    );
  };

  const getPayout = (p) => {
    if (p.netPayout) return Number(p.netPayout);
    if (p.grossPayout) return Number(p.grossPayout);
    if (p.estPayout) return Number(p.estPayout);
    return getQty(p) * getPrice(p);
  };

  // Separate active pools vs completed or bought batches
  const activePledges = farmerPledges.filter(p => 
    p.status !== 'BOUGHT' && p.status !== 'COMPLETED' && p.status !== 'Completed' && p.status !== 'Delivered'
  );

  const completedPledges = farmerPledges.filter(p => 
    p.status === 'BOUGHT' || p.status === 'COMPLETED' || p.status === 'Completed' || p.status === 'Delivered'
  );

  const activePledgedKg = activePledges.reduce((sum, p) => sum + getQty(p), 0);
  const pendingPayout = activePledges.reduce((sum, p) => sum + getPayout(p), 0);
  const deliveredKg = completedPledges.reduce((sum, p) => sum + getQty(p), 0);

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'IN_POOLING':
        return <span className="fp-status-badge fp-status-pooling"><FaClock size={10} /> In Pooling</span>;
      case 'POOLED':
        return <span className="fp-status-badge fp-status-pickup"><FaWeightHanging size={10} /> Pooled</span>;
      case 'COMPLETED':
        return <span className="fp-status-badge fp-status-paid"><FaCheckCircle size={10} /> Completed Target</span>;
      case 'BOUGHT':
        return <span className="fp-status-badge" style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}><FaShoppingBag size={10} /> Bought </span>;
      default:
        return <span className="fp-status-badge fp-status-pooling">{status}</span>;
    }
  };

  return (
    <div className="fp-page">
      <div className="fp-container">
        {/* Header */}
        <div className="fp-top-bar">
          <div>
            <h1 className="fp-greeting">Welcome back, {userName}</h1>
          </div>
          <Link to="/log-harvest" className="fp-btn-pledge-link">
            <button className="fp-btn-pledge">
              <FaPlus size={12} /> Log New Harvest
            </button>
          </Link>
        </div>

        {/* Statistics Cards */}
        <div className="fp-stats-grid">
          <div className="fp-stat-card">
            <div className="fp-stat-header">
              <span className="fp-stat-title">Active Pledged Yield</span>
              <div className="fp-stat-icon-box"><FaWeightHanging color="#064e3b" /></div>
            </div>
            <p className="fp-stat-value">{activePledgedKg.toLocaleString()} <span className="fp-unit">kg</span></p>
            <p className="fp-stat-foot">Active Pools ({activePledges.length})</p>
          </div>

          <div className="fp-stat-card">
            <div className="fp-stat-header">
              <span className="fp-stat-title">Pending Payout</span>
              <div className="fp-stat-icon-box"><FaWallet color="#059669" /></div>
            </div>
            <p className="fp-stat-value">KSH {pendingPayout.toLocaleString()}</p>
            <p className="fp-stat-foot">Releasing upon depot weigh-in</p>
          </div>

          <div className="fp-stat-card">
            <div className="fp-stat-header">
              <span className="fp-stat-title">Yield Bought</span>
              <div className="fp-stat-icon-box"><FaTruck color="#0284c7" /></div>
            </div>
            <p className="fp-stat-value">{deliveredKg.toLocaleString()} <span className="fp-unit">kg</span></p>
            <p className="fp-stat-foot">Completed or Sold ({completedPledges.length})</p>
          </div>
        </div>

        {/* Table */}
        <div className="fp-table-card">
          <div className="fp-table-header">
            <h2 className="fp-table-title">Your Harvest Pledges</h2>
            <span className="fp-table-count">{farmerPledges.length} Total Records</span>
          </div>

          {error && (
            <div style={{ padding: '16px', margin: '16px', backgroundColor: '#fef2f2', color: '#b91c1c', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaExclamationCircle /> {error}
            </div>
          )}

          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading records...</div>
          ) : (
            <div className="fp-table-wrapper">
              <table className="fp-table">
                <thead>
                  <tr>
                    <th>Pledge ID</th>
                    <th>Crop</th>
                    <th>Pledged Volume</th>
                    <th>Intake Hub</th>
                    <th>Contract Rate</th>
                    <th>Est. Payout</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {farmerPledges.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                        No harvest pledges logged yet. Click "Log New Harvest" to begin.
                      </td>
                    </tr>
                  ) : (
                    farmerPledges.map((item) => {
                      const code = item.pledgeCode || item._id || '';
                      const id = code.length > 8 ? code.slice(-8).toUpperCase() : code;
                      const crop = item.pool?.crop || item.crop || 'N/A';
                      const hub = item.pool?.hub || item.hub || item.intakeHub || 'N/A';
                      const qty = getQty(item);
                      const price = getPrice(item);
                      const payout = getPayout(item);
                      const status = item.status || 'IN_POOLING';

                      return (
                        <tr key={item._id || item.pledgeCode}>
                          <td className="fp-td-code">#{id}</td>
                          <td className="fp-td-bold">{crop}</td>
                          <td>{qty.toLocaleString()} kg</td>
                          <td>{hub}</td>
                          <td className="fp-td-green">{price > 0 ? `KSH ${price.toLocaleString()}/kg` : 'N/A'}</td>
                          <td className="fp-td-bold">KSH {payout.toLocaleString()}</td>
                          <td>
                            {renderStatusBadge(status)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}