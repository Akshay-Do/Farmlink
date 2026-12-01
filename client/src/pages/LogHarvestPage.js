import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FaArrowLeft, 
  FaLeaf, 
  FaWeightHanging, 
  FaMapMarkerAlt, 
  FaShieldAlt, 
  FaCheckCircle, 
  FaInfoCircle,
  FaCalculator,
  FaPlusCircle,
  FaUsers
} from 'react-icons/fa';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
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

const INITIAL_CROPS = [
  'Highland Potatoes',
  'Irish Potatoes',
  'Bulb Onions',
  'Red Onions',
  'Tomatoes',
  'Carrots',
  'Green Beans',
  'Cabbage',
  'Maize'
];

const INITIAL_AREAS = [
  'Meru East Region',
  'Nyeri Central',
  'Nakuru',
  'Eldoret West',
  'Machakos East',
  'Nyandarua Central'
];

// Click listener component for Leaflet Map
function LocationPickerMarker({ position, setPosition, setFormData }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      setPosition([lat, lng]);
      setFormData(prev => ({
        ...prev,
        farmLocation: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
        latitude: lat,
        longitude: lng
      }));
    },
  });

  return position ? <Marker position={position} /> : null;
}

export default function LogHarvestPage() {
  const navigate = useNavigate();
  const [allPools, setAllPools] = useState([]);
  const [loadingPools, setLoadingPools] = useState(true);

  // Persistent dropdown lists loaded from localStorage or defaults
  const [cropsList, setCropsList] = useState(() => {
    const saved = localStorage.getItem('farmlink_custom_crops');
    return saved ? JSON.parse(saved) : INITIAL_CROPS;
  });

  const [areasList, setAreasList] = useState(() => {
    const saved = localStorage.getItem('farmlink_custom_areas');
    return saved ? JSON.parse(saved) : INITIAL_AREAS;
  });

  // Filter selections
  const [selectedCrop, setSelectedCrop] = useState(cropsList[0] || 'Highland Potatoes');
  const [customCrop, setCustomCrop] = useState('');
  
  const [selectedArea, setSelectedArea] = useState(areasList[0] || 'Meru East Region');
  const [customArea, setCustomArea] = useState('');

  const [isCreatingNewPool, setIsCreatingNewPool] = useState(false);

  const activeHubOrArea = customArea.trim() || selectedArea;
  const initialCoords = HUB_COORDINATES[activeHubOrArea] || [0.0507, 37.6471];

  // Leaflet Map Marker State
  const [mapCenter, setMapCenter] = useState(initialCoords);
  const [markerPos, setMarkerPos] = useState(initialCoords);

  // Harvest Contribution Details
  const [formData, setFormData] = useState({
    poolId: '',
    quantityKg: 500,
    harvestDate: '2026-12-01',
    farmLocation: `${activeHubOrArea} Area (Lat: ${initialCoords[0].toFixed(4)}, Lng: ${initialCoords[1].toFixed(4)})`,
    latitude: initialCoords[0],
    longitude: initialCoords[1],
    qualityGrade: 'Grade A Export',
    notes: ''
  });

  // Update map center and coordinates when regional area changes
  useEffect(() => {
    const coords = HUB_COORDINATES[activeHubOrArea] || [0.0507, 37.6471];
    setMapCenter(coords);
    setMarkerPos(coords);
    setFormData(prev => ({
      ...prev,
      farmLocation: `${activeHubOrArea} Area (Lat: ${coords[0].toFixed(4)}, Lng: ${coords[1].toFixed(4)})`,
      latitude: coords[0],
      longitude: coords[1]
    }));
  }, [activeHubOrArea]);

  // New Pool Creation Form Data
  const [newPoolData, setNewPoolData] = useState({
    targetKg: 10000,
    unitPriceNum: 65,
    category: 'Tubers',
    cutoffDate: '2026-12-31'
  });

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [logId, setLogId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch active pools
  useEffect(() => {
    const fetchPools = async () => {
      try {
        const response = await API.get('/pools');
        setAllPools(response.data || []);
      } catch (err) {
        console.error('Failed to load pools:', err);
      } finally {
        setLoadingPools(false);
      }
    };
    fetchPools();
  }, []);

  const activeCrop = customCrop.trim() || selectedCrop;

  // Filter active pools matching crop and hub/area
  const matchingPools = allPools.filter(pool => {
    const matchesCrop = pool.crop?.toLowerCase().trim() === activeCrop.toLowerCase().trim();
    const matchesHub = pool.hub?.toLowerCase().trim() === activeHubOrArea.toLowerCase().trim();
    const isActive = ['OPEN', 'IN_POOLING', 'POOLED'].includes(pool.status);
    return matchesCrop && matchesHub && isActive;
  });

  // Auto-select first matching pool if available
  useEffect(() => {
    if (matchingPools.length > 0 && !isCreatingNewPool) {
      setFormData(prev => ({ ...prev, poolId: matchingPools[0]._id || matchingPools[0].id }));
    } else {
      setFormData(prev => ({ ...prev, poolId: '' }));
    }
  }, [selectedCrop, customCrop, selectedArea, customArea, matchingPools.length, isCreatingNewPool]);

  const isNewPoolMode = isCreatingNewPool || matchingPools.length === 0;
  const currentPool = matchingPools.find(p => (p._id || p.id) === formData.poolId) || matchingPools[0];

  const unitPrice = isNewPoolMode
    ? (Number(newPoolData.unitPriceNum) || 0)
    : (Number(currentPool?.unitPriceNum || currentPool?.pricePerKg) || 0);

  const loggedQty = Number(formData.quantityKg) || 0;
  const estGrossPayout = (loggedQty * unitPrice).toFixed(2);
  const logisticsFee = (parseFloat(estGrossPayout) * 0.03).toFixed(2);
  const estNetPayout = (parseFloat(estGrossPayout) - parseFloat(logisticsFee)).toFixed(2);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNewPoolChange = (e) => {
    const { name, value } = e.target;
    setNewPoolData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      // Save custom crop to dropdown list if it's new
      if (customCrop.trim() && !cropsList.includes(customCrop.trim())) {
        const updatedCrops = [...cropsList, customCrop.trim()];
        setCropsList(updatedCrops);
        localStorage.setItem('farmlink_custom_crops', JSON.stringify(updatedCrops));
      }

      // Save custom area to dropdown list if it's new
      if (customArea.trim() && !areasList.includes(customArea.trim())) {
        const updatedAreas = [...areasList, customArea.trim()];
        setAreasList(updatedAreas);
        localStorage.setItem('farmlink_custom_areas', JSON.stringify(updatedAreas));
      }

      const payload = {
        crop: activeCrop,
        hub: activeHubOrArea,
        quantityKg: loggedQty,
        harvestDate: formData.harvestDate,
        farmLocation: formData.farmLocation,
        latitude: formData.latitude,     
        longitude: formData.longitude,   
        qualityGrade: formData.qualityGrade,
        notes: formData.notes,
        createNewPool: isNewPoolMode,
      };

      if (isNewPoolMode) {
        payload.unitPriceNum = Number(newPoolData.unitPriceNum);
        payload.targetKg = Number(newPoolData.targetKg);
        payload.category = newPoolData.category;
        payload.cutoffDate = newPoolData.cutoffDate;
      } else {
        payload.poolId = formData.poolId;
      }

      const response = await API.post('/pledges', payload);

      setLogId(response.data.pledge?.pledgeCode || `LOG-${Math.floor(10000 + Math.random() * 90000)}`);
      setIsSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to submit harvest log');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPools) {
    return <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>Loading active regional pools...</div>;
  }

  return (
    <div className="lh-page">
      <div className="lh-container">
        <Link to="/farmer-portal" className="lh-back-link">
          <button className="lh-back-btn">
            <FaArrowLeft size={12} /> Back to Farmer Portal
          </button>
        </Link>

        {!isSubmitted ? (
          <div className="lh-layout">
            <div className="lh-form-col">
              <div className="lh-header-card">
                <span className="lh-badge">FARMER HARVEST LOGGING</span>
                <h1 className="lh-title">Select Crop & Regional Area Pool</h1>
                <p className="lh-sub">
                  Choose your harvest crop to join an existing regional pool or initiate a new aggregation pool for neighboring farmers.
                </p>
              </div>

              {error && (
                <div style={{ color: '#dc2626', padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', marginBottom: '16px' }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="lh-form">
                {/* STEP 1: CROP & REGION SELECTION */}
                <div className="lh-card">
                  <h3 className="lh-card-title"><FaLeaf color="#059669" /> 1. Select Crop & Regional Area</h3>
                  <div className="lh-grid-2">
                    <div className="lh-field">
                      <label className="lh-label">Harvest Crop</label>
                      <select 
                        value={selectedCrop} 
                        onChange={(e) => {
                          if (e.target.value !== 'Other') setCustomCrop('');
                          setSelectedCrop(e.target.value);
                        }}
                        className="lh-select"
                      >
                        {cropsList.map(c => <option key={c} value={c}>{c}</option>)}
                        <option value="Other">Other / Custom Crop...</option>
                      </select>
                    </div>

                    <div className="lh-field">
                      <label className="lh-label">Region / Area</label>
                      <select 
                        value={selectedArea} 
                        onChange={(e) => {
                          if (e.target.value !== 'Other') setCustomArea('');
                          setSelectedArea(e.target.value);
                        }}
                        className="lh-select"
                      >
                        {areasList.map(a => <option key={a} value={a}>{a}</option>)}
                        <option value="Other">Other / Custom Area...</option>
                      </select>
                    </div>
                  </div>

                  {selectedCrop === 'Other' && (
                    <div className="lh-field" style={{ marginTop: '12px' }}>
                      <label className="lh-label">Enter Custom Crop Name</label>
                      <input 
                        type="text"
                        placeholder="e.g. Sweet Potatoes"
                        value={customCrop}
                        onChange={(e) => setCustomCrop(e.target.value)}
                        className="lh-input"
                        required
                      />
                    </div>
                  )}

                  {selectedArea === 'Other' && (
                    <div className="lh-field" style={{ marginTop: '12px' }}>
                      <label className="lh-label">Enter Custom Region / Area</label>
                      <input 
                        type="text"
                        placeholder="e.g. Kitui Central"
                        value={customArea}
                        onChange={(e) => setCustomArea(e.target.value)}
                        className="lh-input"
                        required
                      />
                    </div>
                  )}
                </div>

                {/* STEP 2: MATCHING POOLS OR CREATE POOL */}
                <div className="lh-card">
                  <h3 className="lh-card-title"><FaUsers color="#059669" /> 2. Aggregation Pool Option</h3>

                  {matchingPools.length > 0 && !isCreatingNewPool ? (
                    <div>
                      <p style={{ fontSize: '14px', color: '#047857', marginBottom: '12px' }}>
                        Found <strong>{matchingPools.length} active pool(s)</strong> for {activeCrop} in {activeHubOrArea}:
                      </p>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {matchingPools.map(pool => {
                          const pid = pool._id || pool.id;
                          const rate = pool.unitPriceNum || pool.pricePerKg || 65;
                          const filledPct = Math.min(100, Math.round(((pool.currentKg || 0) / pool.targetKg) * 100));
                          const cutoffDate = pool.cutoffDate ? new Date(pool.cutoffDate).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                timeZone: 'UTC',
                              }) : 'N/A';
                          return (
                            <label 
                              key={pid}
                              style={{
                                border: formData.poolId === pid ? '2px solid #059669' : '1px solid #e2e8f0',
                                backgroundColor: formData.poolId === pid ? '#f0fdf4' : '#fff',
                                padding: '14px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                display: 'block'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                  <input 
                                    type="radio" 
                                    name="poolId" 
                                    value={pid}
                                    checked={formData.poolId === pid}
                                    onChange={(e) => setFormData(prev => ({ ...prev, poolId: e.target.value }))}
                                    style={{ marginRight: '8px' }}
                                  />
                                  <strong>Pool #{pool.poolCode || pid.slice(-6).toUpperCase()}</strong>
                                </div>
                                <span style={{ fontWeight: 'bold', color: '#059669' }}>KSH {rate}/kg</span>
                              </div>
                              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                                Progress: {pool.currentKg || 0} / {pool.targetKg?.toLocaleString()} kg ({filledPct}% filled)
                              </div>
                              <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
                                Cutoff Date: {cutoffDate}
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      <button 
                        type="button" 
                        onClick={() => setIsCreatingNewPool(true)}
                        style={{ marginTop: '16px', background: 'none', border: 'none', color: '#0284c7', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: '500' }}
                      >
                        <FaPlusCircle /> No suitable pool? Create a new pool for {activeCrop}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', padding: '14px', borderRadius: '8px', marginBottom: '16px' }}>
                        <p style={{ margin: 0, color: '#1e40af', fontSize: '14px' }}>
                          {matchingPools.length === 0 ? (
                            <>No active pool found for <strong>{activeCrop}</strong> in <strong>{activeHubOrArea}</strong>. Create a new pool below so local farmers can aggregate with you!</>
                          ) : (
                            <>Creating a new pool for <strong>{activeCrop}</strong> in <strong>{activeHubOrArea}</strong>.</>
                          )}
                        </p>
                      </div>

                      {matchingPools.length > 0 && (
                        <button 
                          type="button" 
                          onClick={() => setIsCreatingNewPool(false)}
                          style={{ marginBottom: '16px', background: 'none', border: 'none', color: '#059669', cursor: 'pointer', fontSize: '13px', textDecoration: 'underline' }}
                        >
                          ← Switch back to existing pools ({matchingPools.length} available)
                        </button>
                      )}

                      <div className="lh-grid-2">
                        <div className="lh-field">
                          <label className="lh-label">Expected Pool Target Volume (kg)</label>
                          <input 
                            type="number"
                            name="targetKg"
                            min="1000"
                            step="500"
                            value={newPoolData.targetKg}
                            onChange={handleNewPoolChange}
                            className="lh-input"
                            required
                          />
                        </div>

                        <div className="lh-field">
                          <label className="lh-label">Proposed Contract Off-Take Rate (KSH/kg)</label>
                          <input 
                            type="number"
                            name="unitPriceNum"
                            min="1"
                            value={newPoolData.unitPriceNum}
                            onChange={handleNewPoolChange}
                            className="lh-input"
                            required
                          />
                        </div>

                        <div className="lh-field">
                          <label className="lh-label">Crop Category</label>
                          <select 
                            name="category"
                            value={newPoolData.category}
                            onChange={handleNewPoolChange}
                            className="lh-select"
                          >
                            <option value="Tubers">Tubers</option>
                            <option value="Alliums">Alliums</option>
                            <option value="Vegetables">Vegetables</option>
                            <option value="Legumes">Legumes</option>
                          </select>
                        </div>

                        <div className="lh-field">
                          <label className="lh-label">Pool Cutoff / Intake Window</label>
                          <input 
                            type="date"
                            name="cutoffDate"
                            value={newPoolData.cutoffDate}
                            onChange={handleNewPoolChange}
                            className="lh-input"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* STEP 3: HARVEST DETAILS */}
                <div className="lh-card">
                  <h3 className="lh-card-title"><FaWeightHanging color="#059669" /> 3. Your Harvest Contribution</h3>
                  <div className="lh-grid-2">
                    <div className="lh-field">
                      <label className="lh-label">Your Logged Volume (kg)</label>
                      <input 
                        type="number"
                        name="quantityKg"
                        min="50"
                        step="50"
                        value={formData.quantityKg}
                        onChange={handleInputChange}
                        className="lh-input"
                        required
                      />
                      <span className="lh-hint">Minimum pledge: 50 kg</span>
                    </div>

                    <div className="lh-field">
                      <label className="lh-label">Expected Delivery Date</label>
                      <input 
                        type="date"
                        name="harvestDate"
                        value={formData.harvestDate}
                        onChange={handleInputChange}
                        className="lh-input"
                        required
                      />
                    </div>
                  </div>
                </div>
                
                {/* STEP 4: FARM LOCATION, MAP & GRADE */}
                <div className="lh-card">
                  <h3 className="lh-card-title"><FaMapMarkerAlt color="#059669" /> 4. Farm Location & Grade</h3>
                  <div className="lh-grid-2">
                    <div className="lh-field">
                      <label className="lh-label">Sub-County / Farm Plot Location</label>
                      <input 
                        type="text"
                        name="farmLocation"
                        placeholder="e.g. Plot 14"
                        value={formData.farmLocation}
                        onChange={handleInputChange}
                        className="lh-input"
                        required
                      />
                    </div>

                    <div className="lh-field">
                      <label className="lh-label">Declared Quality Grade</label>
                      <select 
                        name="qualityGrade" 
                        value={formData.qualityGrade} 
                        onChange={handleInputChange}
                        className="lh-select"
                      >
                        <option value="Grade A Export">Grade A (Export / Premium)</option>
                        <option value="Grade B Standard">Grade B (Standard Market)</option>
                        <option value="Grade C Processing">Grade C (Industrial)</option>
                      </select>
                    </div>
                  </div>

                  {/* LEAFLET INTERACTIVE MAP */}
                  <div style={{ marginTop: '16px', marginBottom: '16px' }}>
                    <label className="lh-label" style={{ display: 'block', marginBottom: '6px' }}>
                      Pin Your Farm Location on Map (Click to select)
                    </label>
                    <div style={{ height: '240px', width: '100%', borderRadius: '8px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
                      <MapContainer 
                        center={mapCenter} 
                        zoom={11} 
                        style={{ height: '100%', width: '100%' }}
                        key={`${mapCenter[0]}-${mapCenter[1]}`}
                      >
                        <TileLayer
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        />
                        <LocationPickerMarker 
                          position={markerPos} 
                          setPosition={setMarkerPos} 
                          setFormData={setFormData} 
                        />
                      </MapContainer>
                    </div>
                    <span style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', display: 'block' }}>
                      Click on the map near {activeHubOrArea} to accurately pin your farm for collection trucks.
                    </span>
                  </div>

                  <div className="lh-field" style={{ marginTop: '16px' }}>
                    <label className="lh-label">Additional Logistics / Transport Notes (Optional)</label>
                    <textarea 
                      name="notes"
                      rows="2"
                      placeholder="e.g. Access via tarmac road..."
                      value={formData.notes}
                      onChange={handleInputChange}
                      className="lh-textarea"
                    />
                  </div>
                </div>

                <button type="submit" className="lh-btn-submit" disabled={submitting}>
                  {submitting 
                    ? 'Logging Harvest...' 
                    : isNewPoolMode 
                      ? 'Create Pool & Pledge Harvest' 
                      : 'Submit Harvest Log to Pool'}
                </button>
              </form>
            </div>

            {/* SIDEBAR CALCULATOR */}
            <div className="lh-sidebar-col">
              <div className="lh-card lh-estimator-card">
                <div className="lh-estimator-header">
                  <FaCalculator color="#064e3b" size={20} />
                  <div>
                    <h3 className="lh-estimator-title">Payout Estimator</h3>
                    <p className="lh-estimator-sub">
                      {isNewPoolMode ? 'Estimate based on proposed rate' : 'Live estimate based on contracted off-take rates'}
                    </p>
                  </div>
                </div>

                <div className="lh-summary-list">
                  <div className="lh-summary-item">
                    <span>Selected Crop</span>
                    <strong>{activeCrop}</strong>
                  </div>
                  <div className="lh-summary-item">
                    <span>Regional Area</span>
                    <strong>{activeHubOrArea}</strong>
                  </div>
                  <div className="lh-summary-item">
                    <span>Off-Take Rate</span>
                    <strong className="lh-green">
                      KSH {unitPrice.toLocaleString()} / kg
                      {isNewPoolMode && <span style={{ fontSize: '10px', color: '#0284c7', marginLeft: '4px' }}>(Proposed)</span>}
                    </strong>
                  </div>
                  <div className="lh-summary-item">
                    <span>Logged Volume</span>
                    <strong>{loggedQty.toLocaleString()} kg</strong>
                  </div>
                </div>

                <div className="lh-breakdown-box">
                  <div className="lh-breakdown-row">
                    <span>Estimated Gross</span>
                    <span>KSH {Number(estGrossPayout).toLocaleString()}</span>
                  </div>
                  <div className="lh-breakdown-row">
                    <span>Depot & Handling (3%)</span>
                    <span>-KSH {Number(logisticsFee).toLocaleString()}</span>
                  </div>
                  <div className="lh-breakdown-row lh-total-row">
                    <span>Estimated Net Payout</span>
                    <span>KSH {Number(estNetPayout).toLocaleString()}</span>
                  </div>
                </div>

                <div className="lh-guarantee-note">
                  <FaShieldAlt color="#059669" size={18} />
                  <p>
                    Payouts release automatically to your registered account within 24 hours of depot weigh-in verification.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* SUCCESS SCREEN */
          <div className="lh-success-card">
            <FaCheckCircle size={56} color="#059669" />
            <h1 className="lh-success-title">Harvest Log Confirmed!</h1>
            <p className="lh-success-sub">
              Your harvest reference <strong>{logId}</strong> has been registered into the {activeHubOrArea} pool for {activeCrop}.
            </p>

            <div className="lh-receipt-box">
              <div className="lh-receipt-row">
                <span>Log Reference:</span>
                <strong>{logId}</strong>
              </div>
              <div className="lh-receipt-row">
                <span>Crop Logged:</span>
                <strong>{activeCrop} ({loggedQty.toLocaleString()} kg)</strong>
              </div>
              <div className="lh-receipt-row">
                <span>Farm Pin Location:</span>
                <strong>{formData.farmLocation}</strong>
              </div>
              <div className="lh-receipt-row">
                <span>Coordinates:</span>
                <strong>{formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}</strong>
              </div>
              <div className="lh-receipt-row">
                <span>Contract Rate:</span>
                <strong>KSH {unitPrice.toLocaleString()}/kg</strong>
              </div>
              <div className="lh-receipt-row">
                <span>Est. Net Payout:</span>
                <strong className="lh-green">KSH {Number(estNetPayout).toLocaleString()}</strong>
              </div>
              <div className="lh-receipt-row">
                <span>Regional Area:</span>
                <strong>{activeHubOrArea}</strong>
              </div>
            </div>

            <div className="lh-instructions">
              <FaInfoCircle color="#064e3b" size={16} />
              <p>
                An SMS with collection and weigh-in details will be sent prior to your target delivery date. Other regional farmers can now join this pool!
              </p>
            </div>

            <div className="lh-next-actions">
              <Link to="/farmer-portal" className="lh-btn-primary">
                Return to Farmer Portal
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}