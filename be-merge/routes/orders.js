const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const ShopProduct = require('../models/ShopProduct');
const User = require('../models/User');
const { auth, authorize } = require('../middleware/auth');
const emailService = require('../services/emailService');

// Create order (public - for customers)
router.post('/public', async (req, res) => {
  try {
    const { customer, items, paymentMethod, note, userId } = req.body;
    const wsService = req.app.get('wsService');

    console.log('🛒 Creating order with userId:', userId);

    if (!customer?.fullName || !customer?.phone || !customer?.address) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin khách hàng' });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Giỏ hàng trống' });
    }

    // Validate products and calculate totals
    const orderItems = [];
    let subtotal = 0;
    const managerIds = new Set();

    for (const item of items) {
      const product = await ShopProduct.findById(item.productId || item.id);
      if (!product) {
        return res.status(400).json({ message: `Sản phẩm ${item.name} không tồn tại` });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({ 
          message: `Sản phẩm ${product.name} chỉ còn ${product.stock} ${product.unit}` 
        });
      }

      orderItems.push({
        productId: product._id,
        name: product.name,
        category: product.category,
        price: product.price,
        quantity: item.quantity,
        unit: product.unit,
        image: product.image,
        managerId: product.managerId,
        houseId: product.houseId
      });

      subtotal += product.price * item.quantity;
      
      if (product.managerId) {
        managerIds.add(product.managerId.toString());
      }

      product.stock -= item.quantity;
      await product.save();
    }

    const shippingFee = 0;
    const total = subtotal;

    const order = new Order({
      userId: userId || null,
      customer,
      items: orderItems,
      subtotal,
      shippingFee,
      total,
      paymentMethod: paymentMethod || 'cod',
      note,
      statusHistory: [{ status: 'pending', note: 'Đơn hàng mới được tạo' }]
    });

    await order.save();
    console.log('✅ Order saved with userId:', order.userId);

    // Notify managers via WebSocket and Email
    for (const managerId of managerIds) {
      const managerItems = orderItems.filter(item => item.managerId?.toString() === managerId);
      const managerTotal = managerItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

      if (wsService) {
        wsService.sendNotificationToUser(managerId, {
          type: 'new_order',
          message: `🛒 Đơn hàng mới #${order.orderNumber} - ${managerTotal.toLocaleString('vi-VN')}đ`,
          severity: 'success',
          orderId: order._id,
          orderNumber: order.orderNumber
        });
      }

      try {
        const manager = await User.findById(managerId).select('email fullName');
        if (manager?.email) {
          await emailService.sendNewOrderNotification(manager.email, {
            managerName: manager.fullName,
            orderNumber: order.orderNumber,
            customerName: customer.fullName,
            customerPhone: customer.phone,
            customerAddress: customer.address,
            items: managerItems,
            total: managerTotal,
            paymentMethod: paymentMethod === 'cod' ? 'Thanh toán khi nhận hàng' : 'Chuyển khoản'
          });
          console.log(`📧 New order email sent to manager ${manager.email}`);
        }
      } catch (emailErr) {
        console.error('Email notification error:', emailErr.message);
      }
    }

    res.status(201).json({
      message: 'Đặt hàng thành công',
      order: {
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.status
      }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
});

// Get orders for manager
router.get('/manager', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    const matchQuery = {};
    if (req.user.role === 'manager') {
      matchQuery['items.managerId'] = req.user.userId;
    }
    if (status) {
      matchQuery.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const orders = await Order.find(matchQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('items.houseId', 'name');

    const total = await Order.countDocuments(matchQuery);

    res.json({
      orders,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error('Get manager orders error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update order status
router.patch('/:id/status', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Cập nhật trạng thái: ${status}`,
      updatedAt: new Date(),
      updatedBy: req.user.userId
    });

    if (status === 'delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
    }

    await order.save();
    res.json(order);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get order by number (public - for tracking)
router.get('/track/:orderNumber', async (req, res) => {
  try {
    const order = await Order.findOne({ orderNumber: req.params.orderNumber })
      .select('orderNumber status paymentStatus total items.name items.quantity createdAt statusHistory');

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    res.json(order);
  } catch (error) {
    console.error('Track order error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get order statistics
router.get('/stats', auth, authorize('manager', 'superadmin'), async (req, res) => {
  try {
    const matchQuery = req.user.role === 'manager' ? { 'items.managerId': req.user.userId } : {};

    const stats = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$total' }
        }
      }
    ]);

    const totalOrders = stats.reduce((sum, s) => sum + s.count, 0);
    const totalRevenue = stats.filter(s => s._id === 'delivered').reduce((sum, s) => sum + s.totalRevenue, 0);

    res.json({
      totalOrders,
      totalRevenue,
      byStatus: stats.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {})
    });
  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get my orders (for logged in users)
router.get('/my-orders', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    console.log('📦 Fetching orders for userId:', req.user.userId);

    // Find orders by userId OR by customer phone (for orders created before userId was added)
    const user = await User.findById(req.user.userId).select('phone');
    const query = user?.phone 
      ? { $or: [{ userId: req.user.userId }, { 'customer.phone': user.phone }] }
      : { userId: req.user.userId };

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

    console.log('📦 Found orders:', orders.length);

    res.json({
      orders,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) }
    });
  } catch (error) {
    console.error('Get my orders error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Cancel order (for users - only pending orders)
router.post('/:id/cancel', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    if (order.userId?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Không có quyền hủy đơn hàng này' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Chỉ có thể hủy đơn hàng đang chờ xác nhận' });
    }

    for (const item of order.items) {
      await ShopProduct.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity }
      });
    }

    order.status = 'cancelled';
    order.statusHistory.push({
      status: 'cancelled',
      note: 'Khách hàng hủy đơn',
      updatedAt: new Date()
    });

    await order.save();
    res.json({ message: 'Đã hủy đơn hàng', order });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
