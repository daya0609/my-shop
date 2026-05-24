const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema({
  product:      { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName:  { type: String, required: true },
  sku:          { type: String, required: true },
  size:         { type: String, required: true },
  category:     { type: String, required: true },
  originalPrice:{ type: Number, required: true }, // the actual selling price set by admin
  unitPrice:    { type: Number, required: true }, // what was charged (may differ if custom)
  quantity:     { type: Number, required: true, min: 1 },
  lineTotal:    { type: Number, required: true }, // unitPrice × quantity
  priceDiff:    { type: Number, default: 0 },     // originalPrice - unitPrice (positive = discount given)
});

const billSchema = new mongoose.Schema({
  billNumber:    { type: String, unique: true },
  customerName:  { type: String, default: 'Walk-in' },
  customerPhone: { type: String, default: '' },

  items: [billItemSchema],

  subtotal:           { type: Number, required: true },
  discountPct:        { type: Number, default: 0 },
  discountAmt:        { type: Number, default: 0 },
  gstPct:             { type: Number, default: 0 },
  gstAmt:             { type: Number, default: 0 },
  totalAmount:        { type: Number, required: true },
  customPriceDiscount:{ type: Number, default: 0 }, // total saved from custom prices

  generatedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  generatedByName: { type: String, required: true },

  status: { type: String, enum: ['paid', 'cancelled'], default: 'paid' },
}, { timestamps: true });

// Auto-generate bill number
billSchema.pre('save', async function (next) {
  if (this.billNumber) return next();
  const last = await this.constructor.findOne({}, {}, { sort: { createdAt: -1 } });
  let nextNum = 1;
  if (last && last.billNumber) {
    const lastNum = parseInt(last.billNumber.replace('MP-', ''));
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }
  this.billNumber = `MP-${String(nextNum).padStart(4, '0')}`;
  next();
});

module.exports = mongoose.model('Bill', billSchema);
