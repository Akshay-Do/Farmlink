const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Pool = require('../models/Pool');
const Pledge = require('../models/Pledge');

const JWT_SECRET = process.env.JWT_SECRET || 'farmlink_super_secret_jwt_key_2026';

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      req.user = jwt.verify(token, JWT_SECRET);
      return next();
    } catch (_) {}
  }

  req.user = { id: new mongoose.Types.ObjectId().toString() };
  next();
};

// GET /api/pledges - Retrieve signed-in farmer's pledges
router.get('/', authMiddleware, async (req, res) => {
  try {
    const pledges = await Pledge.find({ farmer: req.user.id })
      .populate('pool')
      .sort({ createdAt: -1 });

    return res.status(200).json(pledges);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch pledges.' });
  }
});

// GET /api/pledges/pool/:poolId - Retrieve contributors for a specific pool
router.get('/pool/:poolId', async (req, res) => {
  try {
    const { poolId } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(poolId);

    const pool = await Pool.findOne({
      $or: [
        ...(isObjectId ? [{ _id: poolId }] : []),
        { poolCode: poolId },
      ],
    });

    if (!pool) {
      return res.status(404).json({ error: 'Pool not found.' });
    }

    const pledges = await Pledge.find({ pool: pool._id })
      .populate('farmer', 'fullName name email')
      .sort({ createdAt: -1 });

    return res.status(200).json(pledges);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch pool contributors.' });
  }
});

// POST /api/pledges - Log harvest pledge & auto-create pool if missing
router.post('/', authMiddleware, async (req, res) => {
  try {
    const farmerId = req.user.id;
    const {
      poolId,
      crop,
      category,
      hub,
      unitPriceNum,
      targetKg,
      cutoffDate,
      quantityKg,
      harvestDate,
      farmLocation,
      latitude,
      longitude,
      qualityGrade,
      notes,
      createNewPool,
    } = req.body;

    const numericQty = parseFloat(quantityKg);
    if (isNaN(numericQty) || numericQty <= 0) {
      return res.status(400).json({ error: 'Please enter a valid harvest quantity in kg.' });
    }

    let pool = null;

    if (poolId) {
      pool = await Pool.findById(poolId);
    }

    if (!pool && crop && hub && !createNewPool) {
      pool = await Pool.findOne({
        crop: { $regex: new RegExp(`^${crop.trim()}$`, 'i') },
        hub: { $regex: new RegExp(`^${hub.trim()}$`, 'i') },
        status: { $in: ['OPEN', 'IN_POOLING', 'POOLED'] },
      });
    }

    if (!pool) {
      const hubCode = (hub || 'HUB').substring(0, 3).toUpperCase();
      const cropCode = (crop || 'CRP').substring(0, 3).toUpperCase();
      const generatedCode = `${hubCode}-${cropCode}-${Math.floor(1000 + Math.random() * 9000)}`;

      const targetVolume = targetKg ? parseFloat(targetKg) : Math.max(10000, numericQty);
      const cutoff = cutoffDate
        ? new Date(`${cutoffDate}T23:59:59`)
        : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      pool = await Pool.create({
        poolCode: generatedCode,
        crop: crop || 'Highland Potatoes',
        category: category || 'Tubers',
        hub: hub || 'Central Regional Depot',
        targetKg: targetVolume,
        currentKg: 0,
        unitPriceNum: parseFloat(unitPriceNum) || 65,
        cutoffDate: cutoff,
        status: 'OPEN',
        grade: qualityGrade || 'Grade A Standard',
      });
    }

    if (pool.status === 'CLOSED' || pool.status === 'BOUGHT') {
      return res.status(400).json({ error: 'This aggregation pool is closed for new logs.' });
    }

    const grossPayout = numericQty * pool.unitPriceNum;
    const logisticsFee = grossPayout * 0.03;
    const netPayout = grossPayout - logisticsFee;
    const pledgeCode = `LOG-${Math.floor(10000 + Math.random() * 90000)}`;

    const existingPledgesCount = await Pledge.countDocuments({ pool: pool._id });

    let initialStatus = 'IN_POOLING';
    if (pool.currentKg + numericQty >= pool.targetKg) {
      initialStatus = 'COMPLETED';
    } else if (existingPledgesCount > 0) {
      initialStatus = 'POOLED';
    }

    const pledge = await Pledge.create({
      pledgeCode,
      farmer: farmerId,
      pool: pool._id,
      quantityKg: numericQty,
      harvestDate: harvestDate ? new Date(harvestDate) : new Date(),
      farmLocation: farmLocation || 'Regional Harvest Plot',
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      qualityGrade: qualityGrade || pool.grade,
      notes: notes || '',
      grossPayout,
      logisticsFee,
      netPayout,
      status: initialStatus,
    });

    pool.currentKg += numericQty;

    if (pool.currentKg >= pool.targetKg) {
      pool.status = 'COMPLETED';
      await Pledge.updateMany({ pool: pool._id }, { $set: { status: 'COMPLETED' } });
    } else {
      pool.status = 'POOLED';
      if (existingPledgesCount > 0) {
        await Pledge.updateMany({ pool: pool._id }, { $set: { status: 'POOLED' } });
      }
    }

    await pool.save();

    return res.status(201).json({
      message: 'Harvest logged and pledged successfully.',
      pledge,
      pool,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Failed to submit harvest log.' });
  }
});

module.exports = router;