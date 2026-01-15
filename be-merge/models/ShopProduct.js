const mongoose = require('mongoose');

const shopProductSchema = new mongoose.Schema({
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  houseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'House'
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Rau lá', 'Củ quả', 'Củ', 'Gia vị', 'Trái cây', 'Khác']
  },
  description: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  unit: {
    type: String,
    default: 'kg',
    enum: ['kg', 'gram', 'bó', 'cái', 'túi']
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  image: {
    type: String,
    default: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'out_of_stock'],
    default: 'active'
  },
  harvestDate: {
    type: Date
  },
  expiryDate: {
    type: Date
  },
  isOrganic: {
    type: Boolean,
    default: false
  },
  location: {
    type: String
  },
  // Thông tin liên hệ
  contactPhone: {
    type: String
  },
  contactEmail: {
    type: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
shopProductSchema.index({ status: 1, category: 1 });
shopProductSchema.index({ managerId: 1, status: 1 });
shopProductSchema.index({ name: 'text', description: 'text' });

// Virtual for checking if product is available
shopProductSchema.virtual('isAvailable').get(function() {
  return this.status === 'active' && this.stock > 0;
});

// Auto update status based on stock
shopProductSchema.pre('save', function(next) {
  if (this.stock === 0 && this.status === 'active') {
    this.status = 'out_of_stock';
  } else if (this.stock > 0 && this.status === 'out_of_stock') {
    this.status = 'active';
  }
  next();
});

module.exports = mongoose.model('ShopProduct', shopProductSchema);
