const express = require('express');
const router  = express.Router();
const mongoose = require('mongoose');
const { protect, adminOnly } = require('../middleware/auth');

const categorySchema = new mongoose.Schema({
  name:      { type: String, required: true, unique: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

const Category = mongoose.model('Category', categorySchema);

// Seed default categories on first run
const seedCategories = async () => {
  const count = await Category.countDocuments();
  if (count === 0) {
    await Category.insertMany([
      { name: 'Sarees' },
      { name: 'Kurtas' },
      { name: 'Ladies Suits' },
      { name: 'Jeans & Casuals' },
      { name: 'Kids Wear' },
      { name: 'Accessories' },
    ]);
    console.log('✅ Default categories seeded');
  }
};
setTimeout(seedCategories, 3000);

// GET /api/categories  — public to all logged-in users
router.get('/', protect, async (req, res) => {
  try {
    const cats = await Category.find().sort({ name: 1 });
    res.json({ success: true, categories: cats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/categories  — admin only
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim())
      return res.status(400).json({ success: false, message: 'Category name is required' });

    const exists = await Category.findOne({ name: name.trim() });
    if (exists)
      return res.status(400).json({ success: false, message: 'Category already exists' });

    const cat = await Category.create({ name: name.trim() });
    res.status(201).json({ success: true, category: cat });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/categories/:id  — admin only
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat)
      return res.status(404).json({ success: false, message: 'Category not found' });

    // Check if any active products use this category
    const Product = require('../models/Product');
    const inUse = await Product.countDocuments({ category: cat.name, isActive: true });
    if (inUse > 0)
      return res.status(400).json({
        success: false,
        message: `Cannot delete — ${inUse} product${inUse > 1 ? 's are' : ' is'} using this category. Reassign them first.`,
      });

    await Category.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/categories/:id  — admin only (rename)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim())
      return res.status(400).json({ success: false, message: 'Category name is required' });

    const exists = await Category.findOne({ name: name.trim(), _id: { $ne: req.params.id } });
    if (exists)
      return res.status(400).json({ success: false, message: 'Another category with this name already exists' });

    const cat = await Category.findByIdAndUpdate(
      req.params.id, { name: name.trim() }, { new: true }
    );
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found' });

    res.json({ success: true, category: cat });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
