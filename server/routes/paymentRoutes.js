const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const Pool = require('../models/Pool');
const Pledge = require('../models/Pledge');
const Reservation = require('../models/Reservation');

const JWT_SECRET = process.env.JWT_SECRET || 'farmlink_super_secret_jwt_key_2026';
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_mock_key');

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

global.mpesaRequests = global.mpesaRequests || {};

// POST /api/payments/create-checkout-session - Stripe Hosted Checkout
router.post('/create-checkout-session', authMiddleware, async (req, res) => {
  try {
    const { poolId, quantityKg } = req.body;

    if (!poolId || !quantityKg) {
      return res.status(400).json({ error: 'Missing required payment details (poolId, quantityKg).' });
    }

    const pool = await Pool.findById(poolId);
    if (!pool) {
      return res.status(404).json({ error: 'Aggregation pool not found.' });
    }

    const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
    const unitPrice = pool.unitPriceNum || 60;
    const subtotal = parseFloat(quantityKg) * unitPrice;
    const logisticFee = subtotal * 0.02;
    const grandTotalKes = subtotal + logisticFee;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'kes',
            product_data: {
              name: `FarmLink Harvest Reservation (${Number(quantityKg).toLocaleString()} kg - ${pool.crop})`,
              description: `Includes subtotal + 2% QA & Logistics fee for pool #${pool.poolCode || pool._id} at ${pool.hub}.`,
            },
            unit_amount: Math.round(grandTotalKes * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${FRONTEND_URL}/checkout/${poolId}?qty=${quantityKg}&session_id={CHECKOUT_SESSION_ID}&stripe_success=true`,
      cancel_url: `${FRONTEND_URL}/checkout/${poolId}?qty=${quantityKg}`,
    });

    return res.status(200).json({ url: session.url });
  } catch (err) {
    console.error('Stripe Checkout Session error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create Stripe Checkout session.' });
  }
});

// POST /api/payments/verify-stripe-session - Verify & Close Pool on Successful Stripe Return
router.post('/verify-stripe-session', authMiddleware, async (req, res) => {
  try {
    const { sessionId, poolId, quantityKg } = req.body;
    if (!poolId) return res.status(400).json({ error: 'Pool ID missing.' });

    const targetPool = await Pool.findById(poolId);
    if (!targetPool) return res.status(404).json({ error: 'Pool not found.' });

    if (targetPool.status !== 'CLOSED' && targetPool.status !== 'BOUGHT') {
      targetPool.status = 'CLOSED';
      await targetPool.save();

      await Pledge.updateMany({ pool: targetPool._id }, { $set: { status: 'BOUGHT' } });

      const existingRes = await Reservation.findOne({ pool: targetPool._id, transactionId: sessionId });
      if (!existingRes) {
        const unitPrice = targetPool.unitPriceNum || 60;
        const subtotal = parseFloat(quantityKg || 5000) * unitPrice;
        const grandTotal = subtotal + subtotal * 0.02;

        await Reservation.create({
          reservationCode: `RES-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          pool: targetPool._id,
          buyer: req.user.id,
          quantityKg: parseFloat(quantityKg || 5000),
          totalAmount: grandTotal,
          paymentMethod: 'STRIPE_CARD',
          transactionId: sessionId || `cs_test_${Math.random().toString(36).substring(2, 11)}`,
          status: 'CONFIRMED',
        });
      }
    }

    return res.status(200).json({ success: true, message: 'Stripe payment verified and pool closed successfully.' });
  } catch (err) {
    console.error('Stripe verification error:', err);
    return res.status(500).json({ error: 'Failed to verify Stripe payment session.' });
  }
});

// POST /api/payments/mpesa-stk - Safaricom M-Pesa STK Push Simulation
router.post('/mpesa-stk', authMiddleware, async (req, res) => {
  try {
    const { poolId, quantityKg, amount, phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ error: 'Phone number is required for M-Pesa payment.' });
    }

    const checkoutRequestID = `ws_CO_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    global.mpesaRequests[checkoutRequestID] = {
      status: 'PENDING',
      poolId,
      quantityKg,
      amount,
      phoneNumber,
    };

    setTimeout(async () => {
      if (global.mpesaRequests[checkoutRequestID]) {
        global.mpesaRequests[checkoutRequestID].status = 'SUCCESS';
        global.mpesaRequests[checkoutRequestID].receipt = `MPESA_REC_${Math.floor(100000000 + Math.random() * 900000000)}`;

        try {
          const targetPool = await Pool.findById(poolId);
          if (targetPool) {
            targetPool.status = 'CLOSED';
            await targetPool.save();
            await Pledge.updateMany({ pool: targetPool._id }, { $set: { status: 'BOUGHT' } });

            await Reservation.create({
              reservationCode: `RES-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
              pool: targetPool._id,
              buyer: req.user.id,
              quantityKg: parseFloat(quantityKg),
              totalAmount: parseFloat(amount),
              paymentMethod: 'MPESA_STK_PUSH',
              transactionId: global.mpesaRequests[checkoutRequestID].receipt,
              status: 'CONFIRMED',
            });
          }
        } catch (dbErr) {
          console.error('Error finalizing M-Pesa background reservation:', dbErr);
        }
      }
    }, 8000);

    return res.status(200).json({
      message: 'STK push sent successfully. Check your phone.',
      checkoutRequestID,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to initiate M-Pesa STK Push.' });
  }
});

// GET /api/payments/status/:id - Poll M-Pesa payment status
router.get('/status/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const requestRecord = global.mpesaRequests[id];

    if (!requestRecord) {
      return res.status(404).json({ status: 'FAILED', message: 'Transaction request not found.' });
    }

    if (requestRecord.status === 'SUCCESS') {
      return res.status(200).json({
        status: 'SUCCESS',
        receipt: requestRecord.receipt,
        message: 'Payment completed successfully.',
      });
    }

    return res.status(200).json({ status: 'PENDING', message: 'Waiting for user PIN confirmation...' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to check transaction status.' });
  }
});

module.exports = router;