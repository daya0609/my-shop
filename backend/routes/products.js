const express = require('express');
const router  = express.Router();
const { body, validationResult } = require('express-validator');
const Product  = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

// GET /api/products
router.get('/', protect, async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { sku:  { $regex: req.query.search, $options: 'i' } },
      ];
    }
    if (req.query.category) filter.category = req.query.category;
    if (req.query.lowStock === 'true') filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: products.length, products });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/products/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const products = await Product.find({ isActive: true });
    const lowStockItems = products.filter(p => p.stock <= p.lowStockThreshold);
    const totalCostValue = products.reduce((s, p) => s + p.costPrice * p.stock, 0);
    const totalSellValue = products.reduce((s, p) => s + p.sellingPrice * p.stock, 0);

    // Dynamic category breakdown from actual products
    const categoryMap = {};
    products.forEach(p => {
      if (!categoryMap[p.category]) categoryMap[p.category] = { category: p.category, count: 0, totalStock: 0 };
      categoryMap[p.category].count++;
      categoryMap[p.category].totalStock += p.stock;
    });

    res.json({
      success: true,
      stats: {
        totalProducts: products.length,
        lowStockCount: lowStockItems.length,
        lowStockItems: lowStockItems.map(p => ({
          _id: p._id, name: p.name, sku: p.sku, stock: p.stock, threshold: p.lowStockThreshold,
        })),
        totalCostValue:       Math.round(totalCostValue),
        totalSellValue:       Math.round(totalSellValue),
        totalPotentialProfit: Math.round(totalSellValue - totalCostValue),
        categoryBreakdown:    Object.values(categoryMap),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/products/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product || !product.isActive)
      return res.status(404).json({ success: false, message: 'Product not found.' });
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/products
router.post('/', protect, adminOnly, [
  body('name').notEmpty().withMessage('Product name is required'),
  body('category').notEmpty().withMessage('Category is required'),
  body('sku').notEmpty().withMessage('SKU is required'),
  body('size').notEmpty().withMessage('Size/variant is required'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be non-negative'),
  body('lowStockThreshold').isInt({ min: 1 }).withMessage('Threshold must be at least 1'),
  body('costPrice').isFloat({ min: 0 }).withMessage('Cost price must be non-negative'),
  body('profitMargin').isFloat({ min: 0 }).withMessage('Profit margin must be non-negative'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });
  try {
    const exists = await Product.findOne({ sku: req.body.sku.toUpperCase() });
    if (exists)
      return res.status(400).json({ success: false, message: 'SKU already exists.' });
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/products/:id
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product || !product.isActive)
      return res.status(404).json({ success: false, message: 'Product not found.' });

    const fields = ['name','category','sku','size','stock','lowStockThreshold','costPrice','profitMargin','isActive'];
    fields.forEach(f => { if (req.body[f] !== undefined) product[f] = req.body[f]; });

    await product.save();
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/products/:id
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    product.isActive = false;
    await product.save();
    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
