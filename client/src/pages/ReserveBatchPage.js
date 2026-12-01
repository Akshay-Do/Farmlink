import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  FaArrowLeft, 
  FaMapMarkerAlt, 
  FaCalendarAlt, 
  FaShieldAlt, 
  FaCheckCircle, 
  FaInfoCircle,
  FaTruck
} from 'react-icons/fa';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import API from '../services/api';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const HUB_COORDINATES = {
  'Meru East Region': [0.050736459232892495, 37.64711690407653],
  'Nyeri Central': [-0.4201, 36.9476],
  'Nakuru': [-0.3027654491092936, 36.081258896298856],
  'Eldoret West': [0.5143, 35.2698],
  'Machakos East': [-1.5177, 37.2634],
  'Nyandarua Central': [-0.17969667447024043, 36.520885815642586]
};

const formatCutoffDate = (dateString) => {
  if (!dateString) return 'N/A';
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

export default function ReserveBatchPage() {
  const { batchId } = useParams();
  const navigate = useNavigate();

  const [batch, setBatch] = useState(null);
  const [contributors, setContributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reservedKg, setReservedKg] = useState(1000);
  const [isConfirmed, setIsConfirmed] = useState(false);

  useEffect(() => {
    const fetchPoolDetail = async () => {
      try {
        setLoading(true);
        const response = await API.get(`/pools/${batchId}`);
        const poolData = response.data;
        setBatch(poolData);

        const availKg = poolData.currentKg || poolData.currentQuantity || 5000;
        setReservedKg(Math.min(5000, availKg));

        const targetId = poolData._id || poolData.poolCode || batchId;
        const pledgeList =
          Array.isArray(poolData.pledges) && poolData.pledges.length > 0
            ? poolData.pledges
            : await API.get(`/pledges/pool/${targetId}`)
                .then((res) => (Array.isArray(res.data) ? res.data : res.data.pledges || []))
                .catch(() => []);

        setContributors(pledgeList);
      } catch (err) {
        console.error('Failed to retrieve batch detail:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPoolDetail();
  }, [batchId]);

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>Loading batch inspection data...</div>;
  if (!batch) return <div style={{ padding: '60px', textAlign: 'center', color: '#dc2626' }}>Batch ID context not found.</div>;

  const code = batch.poolCode || batch._id || batch.id;
  const crop = batch.crop || batch.cropName;
  const hub = batch.hub || batch.hubLocation;
  const currentKg = batch.currentKg || batch.currentQuantity || 0;
  const targetKg = batch.targetKg || batch.targetQuantity || 10000;
  const priceNum = batch.pricePerKg || batch.unitPriceNum || 0;
  const status = batch.status || 'Open';
  const formattedCutoff = formatCutoffDate(batch.cutoffDate);
  const defaultHubCoords = HUB_COORDINATES[hub] || [0.0507, 37.6471];

  const subtotal = (reservedKg * priceNum).toFixed(2);
  const logisticsFee = (subtotal * 0.02).toFixed(2);
  const totalAmount = (parseFloat(subtotal) + parseFloat(logisticsFee)).toFixed(2);

  const handleConfirmReservation = (e) => {
    e.preventDefault();
    navigate(`/checkout/${code}?qty=${reservedKg}`);
  };

  return (
    <div className="rb-page">
      <div className="rb-container">
        <button onClick={() => navigate('/marketplace')} className="rb-back-btn">
          <FaArrowLeft size={12} /> Back to Wholesale Marketplace
        </button>

        {!isConfirmed ? (
          <div className="rb-layout">
            <div className="rb-details-col">
              <div className="rb-header-card">
                <div className="rb-badge-row">
                  <span className="rb-batch-code">{code}</span>
                  <span className={`rb-status-tag ${status === 'Closed' ? 'rb-closed' : 'rb-open'}`}>
                    {status === 'Closed' ? 'POOL CLOSED' : 'ACTIVE AGGREGATION POOL'}
                  </span>
                </div>
                <h1 className="rb-title">{crop}</h1>
                <div className="rb-meta-row">
                  <span><FaMapMarkerAlt color="#059669" /> {hub}</span>
                  <span><FaCalendarAlt color="#64748b" /> Cutoff: {formattedCutoff}</span>
                </div>
              </div>

              <div className="rb-card">
                <h3 className="rb-card-title">Aggregation Progress</h3>
                <div className="rb-progress-bar-wrapper">
                  <div className="rb-progress-labels">
                    <span>Current Pooled Volume</span>
                    <strong>{currentKg.toLocaleString()} / {targetKg.toLocaleString()} kg</strong>
                  </div>
                  <div className="rb-track">
                    <div 
                      className="rb-fill" 
                      style={{ width: `${Math.min((currentKg / targetKg) * 100, 100)}%` }} 
                    />
                  </div>
                </div>
              </div>

              <div className="rb-card">
                <h3 className="rb-card-title">Harvest Quality Specifications</h3>
                <div className="rb-specs-grid">
                  <div className="rb-spec-item">
                    <span className="rb-spec-label">Quality Grade</span>
                    <span className="rb-spec-val">{batch.grade || 'Grade A Export Quality'}</span>
                  </div>
                  <div className="rb-spec-item">
                    <span className="rb-spec-label">Contract Off-Take Rate</span>
                    <span className="rb-spec-val rb-highlight-price">KSH{priceNum}/kg</span>
                  </div>
                </div>
              </div>

              <div className="rb-card">
                <h3 className="rb-card-title">
                  <FaTruck color="#059669" style={{ marginRight: '8px' }} />
                  Transport Logistics
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '14px' }}>
                  Review contributing farmers, pledged volumes, and pickup coordinates for collection planning.
                </p>

                <div style={{ overflowX: 'auto' }}>
                  <table className="fp-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left', padding: '10px' }}>Farmer Name</th>
                        <th style={{ textAlign: 'left', padding: '10px' }}>Contributed Amount</th>
                        <th style={{ textAlign: 'left', padding: '10px' }}>Pickup Location</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contributors.length === 0 ? (
                        <tr>
                          <td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                            No farmer contribution records found for this pool yet.
                          </td>
                        </tr>
                      ) : (
                        contributors.map((contrib, idx) => {
                          const farmerName =
                            contrib.farmer?.fullName ||
                            contrib.farmer?.name ||
                            contrib.farmerName ||
                            'Verified Farmer';
                          const amountKg = Number(contrib.quantityKg || contrib.quantity || 0);
                          const lat =
                            typeof contrib.latitude === 'number'
                              ? contrib.latitude
                              : defaultHubCoords[0];
                          const lng =
                            typeof contrib.longitude === 'number'
                              ? contrib.longitude
                              : defaultHubCoords[1];
                          const pos = [lat, lng];

                          return (
                            <tr key={contrib._id || contrib.pledgeCode || idx}>
                              <td style={{ padding: '10px', fontWeight: 600 }}>{farmerName}</td>
                              <td style={{ padding: '10px' }}>{amountKg.toLocaleString()} kg</td>
                              <td style={{ padding: '10px', minWidth: '240px' }}>
                                <div
                                  style={{
                                    height: '130px',
                                    width: '100%',
                                    borderRadius: '8px',
                                    overflow: 'hidden',
                                    border: '1px solid #cbd5e1',
                                  }}
                                >
                                  <MapContainer
                                    center={pos}
                                    zoom={12}
                                    scrollWheelZoom={false}
                                    style={{ height: '100%', width: '100%' }}
                                  >
                                    <TileLayer
                                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                    />
                                    <Marker position={pos}>
                                      <Popup>
                                        <strong>{farmerName}</strong>
                                        <br />
                                        {amountKg.toLocaleString()} kg
                                        <br />
                                        {contrib.farmLocation || hub}
                                      </Popup>
                                    </Marker>
                                  </MapContainer>
                                </div>
                                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '4px' }}>
                                  {contrib.farmLocation || hub} ({lat.toFixed(4)}, {lng.toFixed(4)})
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rb-trust-banner">
                <FaShieldAlt size={22} color="#059669" />
                <div>
                  <h4 className="rb-trust-title">FarmLink Quality & Weight Guarantee</h4>
                  <p className="rb-trust-desc">
                    Buyer funds are held and released to smallholder clusters only after physical weigh-in, moisture testing, and QA approval at the intake hub.
                  </p>
                </div>
              </div>
            </div>

            <div className="rb-sidebar-col">
              <div className="rb-card rb-checkout-card">
                <h2 className="rb-checkout-title">Reserve Batch Order</h2>
                <p className="rb-checkout-sub">Secure volume directly from this regional aggregation hub.</p>

                <form onSubmit={handleConfirmReservation} className="rb-form">
                  <div className="rb-field">
                    <div className="rb-label-row">
                      <label className="rb-label">Reserved Volume (kg)</label>
                      <span className="rb-max-text">Max: {currentKg.toLocaleString()} kg</span>
                    </div>
                    <input
                      type="number"
                      min="100"
                      max={currentKg || 50000}
                      step="100"
                      value={reservedKg}
                      onChange={(e) => setReservedKg(Number(e.target.value))}
                      className="rb-input"
                      disabled={status === 'Closed'}
                      required
                    />
                  </div>

                  <div className="rb-breakdown">
                    <div className="rb-breakdown-row">
                      <span>Volume Cost ({reservedKg.toLocaleString()} kg)</span>
                      <span>KSH{subtotal}</span>
                    </div>
                    <div className="rb-breakdown-row">
                      <span>Logistics QA Fee (2%)</span>
                      <span>KSH{logisticsFee}</span>
                    </div>
                    <div className="rb-breakdown-row rb-total-row">
                      <span>Total Commitment</span>
                      <span>KSH{totalAmount}</span>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="rb-btn-submit"
                    disabled={status === 'Closed'}
                  >
                    {status === 'Closed' ? 'Batch Fully Claimed' : 'Confirm & Reserve'}
                  </button>

                  <div className="rb-secure-note">
                    <FaInfoCircle color="#64748b" size={12} />
                    <span>You will not be charged until contract sign-off.</span>
                  </div>
                </form>
              </div>
            </div>
          </div>
        ) : (
          <div className="rb-success-card">
            <FaCheckCircle size={56} color="#059669" />
            <h1 className="rb-success-title">Batch Reservation Committed</h1>
            <p className="rb-success-sub">
              You have successfully secured <strong>{reservedKg.toLocaleString()} kg</strong> of {crop} from {hub}.
            </p>

            <div className="rb-receipt-box">
              <div className="rb-receipt-row">
                <span>Contract ID:</span>
                <strong>ESC-{Math.floor(10000 + Math.random() * 90000)}</strong>
              </div>
              <div className="rb-receipt-row">
                <span>Logistics Total Locked:</span>
                <strong>KSH{totalAmount}</strong>
              </div>
              <div className="rb-receipt-row">
                <span>Intake Depot:</span>
                <strong>{hub}</strong>
              </div>
            </div>

            <div className="rb-next-actions">
              <Link to="/marketplace" className="rb-btn-secondary">
                Return to Marketplace
              </Link>
              <button onClick={() => window.print()} className="rb-btn-primary">
                Download Contract Summary
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}