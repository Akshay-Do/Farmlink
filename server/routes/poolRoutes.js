const express = require('express');
const router = express.Router();
const Pool = require('../models/Pool');

// GET /api/pools - Fetch all aggregation pools
router.get('/', async (req, res) => {
  try {
    const pools = await Pool.find().sort({ createdAt: -1 });
    return res.status(200).json(pools);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch aggregation pools.' });
  }
});

// POST /api/pools - Create a new pool
router.post('/', async (req, res) => {
  try {
    const { crop, category, hub, targetKg, unitPriceNum, cutoffDate, grade } = req.body;

    if (!crop || !hub || !unitPriceNum) {
      return res.status(400).json({ error: 'Crop name, hub location, and contract price per kg are required.' });
    }

    const hubCode = (hub || 'HUB').substring(0, 3).toUpperCase();
    const cropCode = (crop || 'CRP').substring(0, 3).toUpperCase();
    const generatedCode = `${hubCode}-${cropCode}-${Math.floor(1000 + Math.random() * 9000)}`;

    const targetVolume = targetKg ? parseFloat(targetKg) : 10000;
    const cutoff = cutoffDate ? new Date(`${cutoffDate}T23:59:59`) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const pool = await Pool.create({
      poolCode: generatedCode,
      crop: crop.trim(),
      category: category || 'Vegetables',
      hub: hub.trim(),
      targetKg: targetVolume,
      currentKg: 0,
      unitPriceNum: parseFloat(unitPriceNum),
      cutoffDate: cutoff,
      status: 'IN_POOLING',
      grade: grade || 'Grade A Standard',
    });

    return res.status(201).json(pool);
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Failed to create aggregation pool.' });
  }
});

// GET /api/pools/:id - Fetch pool by MongoDB ID or poolCode
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

    const pool = await Pool.findOne({
      $or: [
        ...(isObjectId ? [{ _id: id }] : []),
        { poolCode: id },
      ],
    });

    if (!pool) {
      return res.status(404).json({ error: 'Aggregation pool not found.' });
    }

    return res.status(200).json(pool);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch pool details.' });
  }
});

module.exports = router;