const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { protect, adminOnly, staffOnly } = require('../middleware/auth');

// Simple settings stored as a single document in MongoDB
const settingsSchema = new mongoose.Schema({
  shopName:    { type: String, default: 'Madhav Paridhan' },
  ownerName:   { type: String, default: 'Madhav Ji' },
  phone:       { type: String, default: '' },
  gstNumber:   { type: String, default: '' },
  address:     { type: String, default: '' },
  billPrefix:  { type: String, default: 'MP' },
  notifications: {
    lowStockAlerts:    { type: Boolean, default: true },
    dailySalesSummary: { type: Boolean, default: true },
    weeklyProfitReport:{ type: Boolean, default: true },
    newCustomerAlerts: { type: Boolean, default: false },
  },
}, { timestamps: true });

const Settings = mongoose.model('Settings', settingsSchema);

// ─────────────────────────────────────────────
// GET /api/settings
// Admin and salesman can read shop settings for bill headers
// ─────────────────────────────────────────────
router.get('/', protect, staffOnly, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create({});
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// ─────────────────────────────────────────────
// PUT /api/settings
// Admin only — update shop settings
// ─────────────────────────────────────────────
router.put('/', protect, adminOnly, async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = new Settings();

    const fields = ['shopName', 'ownerName', 'phone', 'gstNumber', 'address',
                    'billPrefix', 'notifications'];
    fields.forEach(f => { if (req.body[f] !== undefined) settings[f] = req.body[f]; });

    await settings.save();
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

module.exports = router;
