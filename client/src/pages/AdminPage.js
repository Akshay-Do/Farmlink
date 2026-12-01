import React, { useState, useEffect, useCallback } from 'react';
import {
  FaUsers,
  FaSeedling,
  FaLayerGroup,
  FaShoppingBag,
  FaWeightHanging,
  FaMoneyBillWave,
  FaCreditCard,
  FaMobileAlt,
  FaSyncAlt,
  FaChartBar
} from 'react-icons/fa';
import API from '../services/api';

const EMPTY_STATS = {
  users: {
    totalUsers: 0,
    totalFarmers: 0,
    totalBuyers: 0,
  },
  harvests: {
    totalHarvestLogs: 0,
    pledgesInPooling: 0,
    pledgesPooled: 0,
    pledgesCompleted: 0,
    pledgesBought: 0,
    totalPledgedKg: 0,
    totalGrossFarmerPayoutKes: 0,
    totalNetFarmerPayoutKes: 0,
    totalFarmerLogisticsFeeKes: 0,
  },
  batches: {
    totalBatches: 0,
    batchesOpen: 0,
    batchesInPooling: 0,
    batchesPooled: 0,
    batchesCompleted: 0,
    batchesClosedOrBought: 0,
    batchesBought: 0,
    totalTargetVolumeKg: 0,
    totalCurrentPooledKg: 0,
    avgPoolFillRatePct: 0,
  },
  payments: {
    totalReservationsCount: 0,
    totalReservedKg: 0,
    totalCheckoutRevenueKes: 0,
    stripeCount: 0,
    mpesaCount: 0,
    stripeRevenueKes: 0,
    mpesaRevenueKes: 0,
  },
  hubBreakdown: [],
};

export default function AdminPage() {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchAdminStats = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      const response = await API.get('/admin/stats');
      setStats({
        ...EMPTY_STATS,
        ...response.data,
        users: { ...EMPTY_STATS.users, ...(response.data.users || {}) },
        harvests: { ...EMPTY_STATS.harvests, ...(response.data.harvests || {}) },
        batches: { ...EMPTY_STATS.batches, ...(response.data.batches || {}) },
        payments: { ...EMPTY_STATS.payments, ...(response.data.payments || {}) },
        hubBreakdown: Array.isArray(response.data.hubBreakdown) ? response.data.hubBreakdown : [],
      });
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      console.error('Failed to fetch admin statistics:', err);
      setError(err.response?.data?.error || err.response?.data?.message || 'Unable to load platform statistics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminStats(false);
  }, [fetchAdminStats]);

  const { users, harvests, batches, payments, hubBreakdown } = stats;

  const kpiCards = [
    {
      label: 'Farmers Signed Up',
      value: users.totalFarmers.toLocaleString(),
      sub: `${users.totalUsers.toLocaleString()} total accounts`,
      icon: <FaUsers color="#059669" size={18} />,
      accent: '#ecfdf5',
    },
    {
      label: 'Harvests Logged',
      value: harvests.totalHarvestLogs.toLocaleString(),
      sub: `${harvests.totalPledgedKg.toLocaleString()} kg total pledged`,
      icon: <FaSeedling color="#0284c7" size={18} />,
      accent: '#f0f9ff',
    },
    {
      label: 'Total Batches / Pools',
      value: batches.totalBatches.toLocaleString(),
      sub: `${batches.avgPoolFillRatePct}% average target fill rate`,
      icon: <FaLayerGroup color="#7c3aed" size={18} />,
      accent: '#f5f3ff',
    },
    {
      label: 'Batches Bought / Closed',
      value: batches.batchesBought.toLocaleString(),
      sub: `${payments.totalReservationsCount.toLocaleString()} confirmed buyer orders`,
      icon: <FaShoppingBag color="#059669" size={18} />,
      accent: '#ecfdf5',
    },
    {
      label: 'Total Pooled Volume',
      value: `${batches.totalCurrentPooledKg.toLocaleString()} kg`,
      sub: `of ${batches.totalTargetVolumeKg.toLocaleString()} kg combined target`,
      icon: <FaWeightHanging color="#d97706" size={18} />,
      accent: '#fffbeb',
    },
    {
      label: 'Buyer Checkout Volume',
      value: `KSH ${Number(payments.totalCheckoutRevenueKes).toLocaleString()}`,
      sub: `${payments.totalReservedKg.toLocaleString()} kg reserved via checkout`,
      icon: <FaMoneyBillWave color="#059669" size={18} />,
      accent: '#ecfdf5',
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', padding: '32px 20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '28px',
            backgroundColor: '#ffffff',
            padding: '24px',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#059669',
                backgroundColor: '#ecfdf5',
                padding: '4px 10px',
                borderRadius: '999px',
                marginBottom: '8px',
              }}
            >
              Platform Analytics
            </span>
            <h1 style={{ margin: 0, fontSize: '28px', color: '#0f172a' }}>Admin Statistics Overview</h1>
            <p style={{ margin: '6px 0 0 0', color: '#64748b', fontSize: '15px' }}>
              Live summary of farmer sign-ups, harvest logs, aggregation batches, and completed purchases.
              {lastUpdated ? ` Last updated at ${lastUpdated}.` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchAdminStats(true)}
            disabled={loading || refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              fontWeight: 600,
              fontSize: '14px',
              cursor: loading || refreshing ? 'not-allowed' : 'pointer',
            }}
          >
            <FaSyncAlt size={13} />
            {refreshing ? 'Refreshing...' : 'Refresh Stats'}
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: '14px 18px',
              marginBottom: '24px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              borderRadius: '10px',
              fontSize: '14px',
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '56px 24px',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '15px',
            }}
          >
            Loading platform statistics...
          </div>
        ) : (
          <>
            {/* Primary Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              {kpiCards.map((card) => (
                <div
                  key={card.label}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '20px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#475569' }}>{card.label}</span>
                    <span
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: card.accent,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {card.icon}
                    </span>
                  </div>
                  <div style={{ fontSize: '28px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                    {card.value}
                  </div>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>{card.sub}</div>
                </div>
              ))}
            </div>

            {/* Detailed Breakdown Row: Harvest Pledges, Batches, Payments */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '18px',
                marginBottom: '24px',
              }}
            >
              {/* Harvest & Payout Breakdown */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                }}
              >
                <h2 style={{ margin: '0 0 14px 0', fontSize: '17px', color: '#0f172a' }}>
                  Harvest Logs & Farmer Payouts
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>In Pooling</span>
                    <strong>{harvests.pledgesInPooling.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Pooled</span>
                    <strong>{harvests.pledgesPooled.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Completed Target</span>
                    <strong>{harvests.pledgesCompleted.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Bought by Off-Taker</span>
                    <strong style={{ color: '#059669' }}>{harvests.pledgesBought.toLocaleString()}</strong>
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '4px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Estimated Gross Payout</span>
                    <strong>KSH {Number(harvests.totalGrossFarmerPayoutKes).toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Depot/Logistics Fee (3%)</span>
                    <span>KSH {Number(harvests.totalFarmerLogisticsFeeKes).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Estimated Net Payout</span>
                    <strong style={{ color: '#059669' }}>
                      KSH {Number(harvests.totalNetFarmerPayoutKes).toLocaleString()}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Batch Lifecycle Breakdown */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                }}
              >
                <h2 style={{ margin: '0 0 14px 0', fontSize: '17px', color: '#0f172a' }}>
                  Batch Lifecycle Status
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Open Pools</span>
                    <strong>{batches.batchesOpen.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>In Pooling</span>
                    <strong>{batches.batchesInPooling.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Pooled</span>
                    <strong>{batches.batchesPooled.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Completed Target</span>
                    <strong>{batches.batchesCompleted.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#323f51' }}>Bought / Closed</span>
                    <strong style={{ color: '#059669' }}>{batches.batchesClosedOrBought.toLocaleString()}</strong>
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '4px 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#64748b' }}>Overall Pool Fill Rate</span>
                    <strong>{batches.avgPoolFillRatePct}%</strong>
                  </div>
                </div>
              </div>

              {/* Payment Channels Breakdown */}
              <div
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                }}
              >
                <h2 style={{ margin: '0 0 14px 0', fontSize: '17px', color: '#0f172a' }}>
                  Payment Channels & Reservations
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px' }}>
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                        <FaCreditCard color="#059669" /> Stripe Card
                      </span>
                      <strong>{payments.stripeCount.toLocaleString()} orders</strong>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>
                      KSH {Number(payments.stripeRevenueKes).toLocaleString()}
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                        <FaMobileAlt color="#16a34a" /> M-Pesa STK Push
                      </span>
                      <strong>{payments.mpesaCount.toLocaleString()} orders</strong>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>
                      KSH {Number(payments.mpesaRevenueKes).toLocaleString()}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '4px' }}>
                    <span style={{ color: '#64748b' }}>Total Confirmed Reservations</span>
                    <strong>{payments.totalReservationsCount.toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Regional Hub & Crop Breakdown Table */}
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <FaChartBar color="#059669" />
                <h2 style={{ margin: 0, fontSize: '17px', color: '#0f172a' }}>
                  Regional Hub & Crop Summary
                </h2>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="fp-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: '10px' }}>Hub / Region</th>
                      <th style={{ textAlign: 'left', padding: '10px' }}>Crop</th>
                      <th style={{ textAlign: 'left', padding: '10px' }}>Category</th>
                      <th style={{ textAlign: 'left', padding: '10px' }}>Batches</th>
                      <th style={{ textAlign: 'left', padding: '10px' }}>Pooled / Target Volume</th>
                      <th style={{ textAlign: 'left', padding: '10px' }}>Bought / Closed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hubBreakdown.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                          No regional batch statistics recorded yet.
                        </td>
                      </tr>
                    ) : (
                      hubBreakdown.map((row, index) => (
                        <tr key={`${row.hub}-${row.crop}-${index}`}>
                          <td style={{ padding: '10px', fontWeight: 600 }}>{row.hub}</td>
                          <td style={{ padding: '10px' }}>{row.crop}</td>
                          <td style={{ padding: '10px' }}>{row.category}</td>
                          <td style={{ padding: '10px' }}>{row.batchCount.toLocaleString()}</td>
                          <td style={{ padding: '10px' }}>
                            {row.pooledKg.toLocaleString()} / {row.targetKg.toLocaleString()} kg
                          </td>
                          <td style={{ padding: '10px' }}>{row.closedOrBoughtCount.toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}