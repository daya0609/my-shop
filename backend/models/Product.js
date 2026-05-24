const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
    // No enum — categories are managed dynamically via the Category model
  },
  sku: {
    type: String,
    required: [true, 'SKU is required'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  size: {
    type: String,
    required: [true, 'Size/variant is required'],
    trim: true,
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
  },
  lowStockThreshold: {
    type: Number,
    required: true,
    default: 5,
    min: 1,
  },
  costPrice: {
    type: Number,
    required: [true, 'Cost price is required'],
    min: 0,
  },
  profitMargin: {
    type: Number,
    required: [true, 'Profit margin is required'],
    min: 0,
  },
  sellingPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

// Auto-calculate selling price before every save
productSchema.pre('save', function (next) {
  this.sellingPrice = Math.round(this.costPrice * (1 + this.profitMargin / 100));
  next();
});

// Virtuals
productSchema.virtual('isLowStock').get(function () {
  return this.stock <= this.lowStockThreshold;
});
productSchema.virtual('stockProfit').get(function () {
  return (this.sellingPrice - this.costPrice) * this.stock;
});

productSchema.set('toJSON',   { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
