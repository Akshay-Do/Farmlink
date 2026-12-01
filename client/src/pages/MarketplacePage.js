import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FaSearch, 
  FaFilter, 
  FaMapMarkerAlt, 
  FaCalendarAlt, 
  FaArrowRight,
  FaEye
} from 'react-icons/fa';
import API from '../services/api';

export default function MarketplacePage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPools = async () => {
      try {
        const response = await API.get('/pools');
        setBatches(response.data);
      } catch (err) {
        console.error('Error loading market pools:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPools();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return 'Oct 30, 2026';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
    } catch (e) {
      return dateString.split('T')[0];
    }
  };

  const filteredBatches = batches.filter(batch => {
    const isClosedOrBought = batch.status === 'CLOSED' || batch.status === 'BOUGHT';
    if (isClosedOrBought) return false; // Hide from Marketplace

    const cropMatch = (batch.crop || batch.cropName || '').toLowerCase().includes(searchTerm.toLowerCase());
    const hubMatch = (batch.hub || batch.hubLocation || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || batch.category === selectedCategory;
    return (cropMatch || hubMatch) && matchesCategory;
  });

  return (
    <div className="mp-page">
      <div className="mp-container">
        <div className="mp-hero-banner">
          <div>
            <h1 className="mp-banner-title">Wholesale Aggregation Marketplace</h1>
            <p className="mp-banner-sub">
              Browse live regional bulk crop pools or pledge volume to command guaranteed contract prices.
            </p>
          </div>
          <Link to="/login" className="su-login-link">
            <button className="mp-btn-pledge">
              Log your Yield & Join a Pool
            </button>
          </Link>
        </div>

        <div className="mp-filter-bar">
          <div className="mp-search-box">
            <FaSearch className="mp-search-icon" />
            <input
              type="text"
              placeholder="Search by crop or hub location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mp-search-input"
            />
          </div>

          <div className="mp-categories">
            <FaFilter color="#64748b" size={12} />
            {['All', 'Tubers', 'Alliums', 'Vegetables', 'Legumes'].map((cat) => (
              <button
                key={cat}
                className={`mp-category-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading active marketplace pools...</div>
        ) : (
          <div className="mp-grid">
            {filteredBatches.map((batch) => {
              const batchId = batch.poolCode || batch._id || batch.id;
              const cropName = batch.crop || batch.cropName;
              const hubName = batch.hub || batch.hubLocation;
              const targetKg = batch.targetKg || batch.targetQuantity || 1;
              const currentKg = batch.currentKg || batch.currentQuantity || 0;
              const unitPrice = batch.pricePerKg || batch.unitPriceNum || 0;
              const status = batch.status === 'Closed' || currentKg >= targetKg ? 'Closed' : 'Open';
              const percent = Math.min(Math.round((currentKg / targetKg) * 100), 100);

              return (
                <div key={batchId} className="mp-card">
                  <div className="mp-card-header">
                    <div>
                      <span className="mp-batch-code">{batchId}</span>
                      <h3 className="mp-crop-title">{cropName}</h3>
                    </div>
                    <span className={`mp-status-tag ${status === 'Closed' ? 'mp-closed' : 'mp-open'}`}>
                      {status === 'Closed' ? 'POOL CLOSED' : 'ACTIVE POOL'}
                    </span>
                  </div>

                  <div className="mp-hub-info">
                    <span className="mp-meta-item">
                      <FaMapMarkerAlt color="#059669" /> {hubName}
                    </span>
                    <span className="mp-meta-item">
                      <FaCalendarAlt color="#64748b" /> Cutoff: {formatDate(batch.cutoffDate) || 'Oct 30, 2026'}
                    </span>
                  </div>

                  <div className="mp-progress-wrapper">
                    <div className="mp-progress-label">
                      <span>Pooled Volume</span>
                      <strong>{currentKg.toLocaleString()} / {targetKg.toLocaleString()} kg ({percent}%)</strong>
                    </div>
                    <div className="mp-track">
                      <div className="mp-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </div>

                  <div className="mp-price-row">
                    <div>
                      <span className="mp-price-label">Contract Rate</span>
                      <p className="mp-price-val">KSH{unitPrice} / kg</p>
                    </div>

                    <div className="mp-card-actions">
                      <button 
                        onClick={() => navigate('/signup')} 
                        className="mp-btn-join"
                        disabled={status === 'Closed'}
                      >
                        {status === 'Closed' ? 'Pool Filled' : 'Join Pool'} <FaArrowRight size={10} />
                      </button>

                      <button 
                        onClick={() => navigate(`/reserve/${batchId}`)} 
                        className="mp-btn-reserve"
                      >
                        <FaEye size={12} /> View & Reserve
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}