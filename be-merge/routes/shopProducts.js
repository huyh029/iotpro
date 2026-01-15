const express = require('express');
const router = express.Router();
const ShopProduct = require('../models/ShopProduct');
const { auth, authorize } = require('../middleware/auth');

// Get all active products (public - for shop)
router.get('/public', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 50 } = req.query;
    
    const query = { status: 'active', stock: { $gt: 0 } };
    
    if (category && category !== 'Tất cả') {
      query.category = category;
    }
    
    if (search) {
      query.$text = { $search: search };
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [products, total] = await Promise.all([
      ShopProduct.find(query)
        .populate('managerId', 'fullName email phone')
        .populate('houseId', 'name location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      ShopProduct.countDocuments(query)
    ]);
    
    res.json({
      products,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get public products error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get all products for manager
router.get('/my-products', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const { status, category, page = 1, limit = 20 } = req.query;
    
    const query = {};
    
    // Manager chỉ xem sản phẩm của mình
    if (req.user.role === 'manager') {
      query.managerId = req.user.userId;
    }
    
    if (status) {
      query.status = status;
    }
    
    if (category) {
      query.category = category;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [products, total] = await Promise.all([
      ShopProduct.find(query)
        .populate('houseId', 'name location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      ShopProduct.countDocuments(query)
    ]);
    
    res.json({
      products,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get my products error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create new product
router.post('/', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const productData = {
      ...req.body,
      managerId: req.user.userId
    };
    
    const product = new ShopProduct(productData);
    await product.save();
    
    await product.populate('managerId', 'fullName email phone');
    await product.populate('houseId', 'name location');
    
    res.status(201).json(product);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update product
router.put('/:id', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const product = await ShopProduct.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Manager chỉ sửa sản phẩm của mình
    if (req.user.role === 'manager' && product.managerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    Object.assign(product, req.body);
    await product.save();
    
    await product.populate('managerId', 'fullName email phone');
    await product.populate('houseId', 'name location');
    
    res.json(product);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete product
router.delete('/:id', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const product = await ShopProduct.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Manager chỉ xóa sản phẩm của mình
    if (req.user.role === 'manager' && product.managerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    await product.deleteOne();
    
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update stock
router.patch('/:id/stock', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const { stock } = req.body;
    
    const product = await ShopProduct.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    
    // Manager chỉ cập nhật sản phẩm của mình
    if (req.user.role === 'manager' && product.managerId.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    product.stock = stock;
    await product.save();
    
    res.json(product);
  } catch (error) {
    console.error('Update stock error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get statistics
router.get('/stats/summary', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const query = req.user.role === 'manager' ? { managerId: req.user.userId } : {};
    
    const [total, active, outOfStock, totalValue] = await Promise.all([
      ShopProduct.countDocuments(query),
      ShopProduct.countDocuments({ ...query, status: 'active' }),
      ShopProduct.countDocuments({ ...query, status: 'out_of_stock' }),
      ShopProduct.aggregate([
        { $match: query },
        { $group: { _id: null, total: { $sum: { $multiply: ['$price', '$stock'] } } } }
      ])
    ]);
    
    res.json({
      total,
      active,
      outOfStock,
      totalValue: totalValue[0]?.total || 0
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
