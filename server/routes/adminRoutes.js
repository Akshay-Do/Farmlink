const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Pledge = require('../models/Pledge');
const Pool = require('../models/Pool');
const Reservation = require('../models/Reservation');

const JWT_SECRET = process.env.JWT_SECRET || 'farmlink_super_secret_jwt_key_2026';
const ADMIN_EMAIL = 'admin@farmlink.co.ke';

const requireAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const adminUser = await User.findById(decoded.id).select('email role');
    const isAdmin =
      adminUser &&
      (adminUser.email || '').toLowerCase() === ADMIN_EMAIL &&
      adminUser.role === 'ADMIN';

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    req.adminUser = adminUser;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

// GET /api/admin/stats - Protected aggregated read-only platform statistics
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const [users, pledges, pools, reservations] = await Promise.all([
      User.find().lean(),
      Pledge.find().populate('pool').lean(),
      Pool.find().lean(),
      Reservation.find().populate('pool').lean(),
    ]);

    const totalUsers = users.length;
    const totalFarmers = users.filter((u) => u.role === 'FARMER').length;
    const totalBuyers = users.filter((u) => u.role === 'BUYER').length;

    const totalHarvestLogs = pledges.length;
    const pledgesInPooling = pledges.filter((p) => p.status === 'IN_POOLING').length;
    const pledgesPooled = pledges.filter((p) => p.status === 'POOLED').length;
    const pledgesCompleted = pledges.filter((p) => p.status === 'COMPLETED').length;
    const pledgesBought = pledges.filter((p) => p.status === 'BOUGHT').length;

    const totalPledgedKg = pledges.reduce((sum, p) => sum + Number(p.quantityKg || 0), 0);
    const totalGrossFarmerPayoutKes = pledges.reduce((sum, p) => sum + Number(p.grossPayout || 0), 0);
    const totalNetFarmerPayoutKes = pledges.reduce((sum, p) => sum + Number(p.netPayout || 0), 0);
    const totalFarmerLogisticsFeeKes = pledges.reduce((sum, p) => sum + Number(p.logisticsFee || 0), 0);

    const totalBatches = pools.length;
    const batchesOpen = pools.filter((p) => p.status === 'OPEN').length;
    const batchesInPooling = pools.filter((p) => p.status === 'IN_POOLING').length;
    const batchesPooled = pools.filter((p) => p.status === 'POOLED').length;
    const batchesCompleted = pools.filter((p) => p.status === 'COMPLETED').length;
    const batchesClosedOrBought = pools.filter((p) => p.status === 'CLOSED' || p.status === 'BOUGHT').length;
    const batchesBought = batchesClosedOrBought;

    const totalTargetVolumeKg = pools.reduce((sum, p) => sum + Number(p.targetKg || 0), 0);
    const totalCurrentPooledKg = pools.reduce((sum, p) => sum + Number(p.currentKg || 0), 0);
    const avgPoolFillRatePct =
      totalTargetVolumeKg > 0 ? Math.min(100, Math.round((totalCurrentPooledKg / totalTargetVolumeKg) * 100)) : 0;

    // Deduplicate confirmed reservations by pool
    const rawConfirmed = reservations.filter((r) => r.status === 'CONFIRMED');
    const uniqueConfirmedMap = new Map();
    for (const resItem of rawConfirmed) {
      const key = resItem.pool?._id
        ? String(resItem.pool._id)
        : String(resItem.transactionId || resItem._id);
      uniqueConfirmedMap.set(key, resItem);
    }
    const confirmedReservations = Array.from(uniqueConfirmedMap.values());

    const totalReservationsCount = confirmedReservations.length;
    const totalReservedKg = confirmedReservations.reduce((sum, r) => sum + Number(r.quantityKg || 0), 0);
    const totalCheckoutRevenueKes = confirmedReservations.reduce((sum, r) => sum + Number(r.totalAmount || 0), 0);

    const stripeCount = confirmedReservations.filter((r) => r.paymentMethod === 'STRIPE_CARD').length;
    const mpesaCount = confirmedReservations.filter((r) => r.paymentMethod === 'MPESA_STK_PUSH').length;
    const stripeRevenueKes = confirmedReservations
      .filter((r) => r.paymentMethod === 'STRIPE_CARD')
      .reduce((sum, r) => sum + Number(r.totalAmount || 0), 0);
    const mpesaRevenueKes = confirmedReservations
      .filter((r) => r.paymentMethod === 'MPESA_STK_PUSH')
      .reduce((sum, r) => sum + Number(r.totalAmount || 0), 0);

    const hubMap = {};
    pools.forEach((pool) => {
      const key = `${pool.hub || 'Unknown Hub'}__${pool.crop || 'Unknown Crop'}`;
      if (!hubMap[key]) {
        hubMap[key] = {
          hub: pool.hub || 'N/A',
          crop: pool.crop || 'N/A',
          category: pool.category || 'Vegetables',
          batchCount: 0,
          pooledKg: 0,
          targetKg: 0,
          closedOrBoughtCount: 0,
        };
      }
      hubMap[key].batchCount += 1;
      hubMap[key].pooledKg += Number(pool.currentKg || 0);
      hubMap[key].targetKg += Number(pool.targetKg || 0);
      if (pool.status === 'CLOSED' || pool.status === 'BOUGHT') {
        hubMap[key].closedOrBoughtCount += 1;
      }
    });

    const hubBreakdown = Object.values(hubMap).sort((a, b) => b.pooledKg - a.pooledKg);

    return res.status(200).json({
      users: {
        totalUsers,
        totalFarmers,
        totalBuyers,
      },
      harvests: {
        totalHarvestLogs,
        pledgesInPooling,
        pledgesPooled,
        pledgesCompleted,
        pledgesBought,
        totalPledgedKg,
        totalGrossFarmerPayoutKes,
        totalNetFarmerPayoutKes,
        totalFarmerLogisticsFeeKes,
      },
      batches: {
        totalBatches,
        batchesOpen,
        batchesInPooling,
        batchesPooled,
        batchesCompleted,
        batchesClosedOrBought,
        batchesBought,
        totalTargetVolumeKg,
        totalCurrentPooledKg,
        avgPoolFillRatePct,
      },
      payments: {
        totalReservationsCount,
        totalReservedKg,
        totalCheckoutRevenueKes,
        stripeCount,
        mpesaCount,
        stripeRevenueKes,
        mpesaRevenueKes,
      },
      hubBreakdown,
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    return res.status(500).json({ error: 'Failed to load admin statistics.' });
  }
});

module.exports = router;