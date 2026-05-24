const express = require('express');
const router  = express.Router();
const { body, validationResult } = require('express-validator');
const Bill    = require('../models/Bill');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

// ─────────────────────────────────────────────
// POST /api/bills  —  Generate a new bill
// ─────────────────────────────────────────────
router.post('/', protect, [
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.productId').notEmpty().withMessage('Product ID required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const { items, customerName, customerPhone, discountPct = 0, gstPct = 0 } = req.body;

    const billItems = [];
    let totalCustomPriceDiscount = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive)
        return res.status(404).json({ success: false, message: `Product not found: ${item.productId}` });

      if (product.stock < item.quantity)
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}`,
        });

      // Use customPrice if provided and valid, else fall back to product selling price
      const unitPrice = (item.customPrice !== undefined && item.customPrice >= 0)
        ? Math.round(item.customPrice)
        : product.sellingPrice;

      const priceDiff = product.sellingPrice - unitPrice; // positive = discount given
      totalCustomPriceDiscount += priceDiff * item.quantity;

      billItems.push({
        product:       product._id,
        productName:   product.name,
        sku:           product.sku,
        size:          product.size,
        category:      product.category,
        originalPrice: product.sellingPrice, // always store the real price
        unitPrice,                           // what was actually charged
        quantity:      item.quantity,
        lineTotal:     unitPrice * item.quantity,
        priceDiff,
      });
    }

    // Calculate bill totals using the custom prices
    const subtotal   = billItems.reduce((s, i) => s + i.lineTotal, 0);
    const discountAmt= Math.round(subtotal * discountPct / 100);
    const afterDisc  = subtotal - discountAmt;
    const gstAmt     = Math.round(afterDisc * gstPct / 100);
    const totalAmount= afterDisc + gstAmt;

    const bill = await Bill.create({
      customerName:        customerName || 'Walk-in',
      customerPhone:       customerPhone || '',
      items:               billItems,
      subtotal,
      discountPct,
      discountAmt,
      gstPct,
      gstAmt,
      totalAmount,
      customPriceDiscount: totalCustomPriceDiscount,
      generatedBy:         req.user._id,
      generatedByName:     req.user.name,
    });

    // Deduct stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: -item.quantity } });
    }

    const populated = await Bill.findById(bill._id).populate('generatedBy', 'name username');
    res.status(201).json({ success: true, bill: populated });

  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// ─────────────────────────────────────────────
// GET /api/bills  —  List bills
// Salesman: own bills only | Admin: all bills
// ─────────────────────────────────────────────
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'salesman') filter.generatedBy = req.user._id;

    if (req.query.date === 'today') {
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const end   = new Date(); end.setHours(23, 59, 59, 999);
      filter.createdAt = { $gte: start, $lte: end };
    } else if (req.query.startDate && req.query.endDate) {
      filter.createdAt = {
        $gte: new Date(req.query.startDate),
        $lte: new Date(new Date(req.query.endDate).setHours(23, 59, 59, 999)),
      };
    }

    if (req.query.salesman && req.user.role === 'admin') filter.generatedBy = req.query.salesman;

    const bills = await Bill.find(filter)
      .populate('generatedBy', 'name username')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bills.length, bills });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// ─────────────────────────────────────────────
// GET /api/bills/stats  —  Analytics for admin and salesman
// ─────────────────────────────────────────────
router.get('/stats', protect, async (req, res) => {
  try {
    const { period = 'month', startDate, endDate } = req.query;
    const now = new Date();
    let start, end;

    if      (period === 'today')  { start = new Date(now); start.setHours(0,0,0,0); end = new Date(now); end.setHours(23,59,59,999); }
    else if (period === 'week')   { start = new Date(now); start.setDate(now.getDate()-7); start.setHours(0,0,0,0); end = new Date(now); end.setHours(23,59,59,999); }
    else if (period === 'month')  { start = new Date(now.getFullYear(), now.getMonth(), 1); end = new Date(now.getFullYear(), now.getMonth()+1, 0, 23,59,59,999); }
    else if (period === 'year')   { start = new Date(now.getFullYear(), 0, 1); end = new Date(now.getFullYear(), 11, 31, 23,59,59,999); }
    else if (period === 'custom' && startDate && endDate) { start = new Date(startDate); end = new Date(new Date(endDate).setHours(23,59,59,999)); }
    else { start = new Date(now.getFullYear(), now.getMonth(), 1); end = new Date(now.getFullYear(), now.getMonth()+1, 0, 23,59,59,999); }

    const filter = { status:'paid', createdAt: { $gte:start, $lte:end } };
    if (req.user.role === 'salesman') {
      filter.generatedBy = req.user._id;
    }

    const bills = await Bill.find(filter);

    const totalRevenue   = bills.reduce((s, b) => s + b.totalAmount, 0);
    const totalBills     = bills.length;
    const totalDiscount  = bills.reduce((s, b) => s + b.discountAmt, 0);
    const totalGST       = bills.reduce((s, b) => s + b.gstAmt, 0);
    const totalCustomDisc= bills.reduce((s, b) => s + (b.customPriceDiscount || 0), 0);

    const allItems       = bills.flatMap(b => b.items);
    const totalItemsSold = allItems.reduce((s, i) => s + i.quantity, 0);

    const productSales = {};
    allItems.forEach(item => {
      const key = item.productName;
      if (!productSales[key]) productSales[key] = { name:key, quantity:0, revenue:0 };
      productSales[key].quantity += item.quantity;
      productSales[key].revenue  += item.lineTotal;
    });
    const topProducts = Object.values(productSales).sort((a,b) => b.quantity - a.quantity).slice(0,10);

    const categorySales = {};
    allItems.forEach(item => {
      if (!categorySales[item.category]) categorySales[item.category] = { quantity:0, revenue:0 };
      categorySales[item.category].quantity += item.quantity;
      categorySales[item.category].revenue  += item.lineTotal;
    });

    const dailyRevenue = {};
    bills.forEach(bill => {
      const day = bill.createdAt.toISOString().split('T')[0];
      if (!dailyRevenue[day]) dailyRevenue[day] = 0;
      dailyRevenue[day] += bill.totalAmount;
    });

    const hourlyRevenue = Array(24).fill(0);
    if (period === 'today') {
      bills.forEach(bill => {
        const hour = new Date(bill.createdAt).getHours();
        hourlyRevenue[hour] += bill.totalAmount;
      });
    }

    const uniqueCustomers = new Set(bills.filter(b => b.customerPhone).map(b => b.customerPhone)).size;

    res.json({
      success: true,
      stats: {
        period: { start, end },
        totalRevenue:    Math.round(totalRevenue),
        totalBills,
        totalItemsSold,
        totalDiscount:   Math.round(totalDiscount),
        totalGST:        Math.round(totalGST),
        totalCustomDisc: Math.round(totalCustomDisc),
        uniqueCustomers,
        avgBillValue:    totalBills ? Math.round(totalRevenue / totalBills) : 0,
        topProducts,
        categorySales,
        dailyRevenue,
        hourlyRevenue,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// ─────────────────────────────────────────────
// GET /api/bills/:id
// ─────────────────────────────────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id).populate('generatedBy', 'name username');
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found.' });
    if (req.user.role === 'salesman' && bill.generatedBy._id.toString() !== req.user._id.toString())
      return res.status(403).json({ success: false, message: 'Access denied.' });
    res.json({ success: true, bill });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// ─────────────────────────────────────────────
// PUT /api/bills/:id/cancel  —  Admin only
// ─────────────────────────────────────────────
router.put('/:id/cancel', protect, adminOnly, async (req, res) => {
  try {
    const bill = await Bill.findById(req.params.id);
    if (!bill) return res.status(404).json({ success: false, message: 'Bill not found.' });
    if (bill.status === 'cancelled')
      return res.status(400).json({ success: false, message: 'Bill already cancelled.' });

    for (const item of bill.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }
    bill.status = 'cancelled';
    await bill.save();
    res.json({ success: true, message: 'Bill cancelled and stock restored.', bill });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

module.exports = router;
