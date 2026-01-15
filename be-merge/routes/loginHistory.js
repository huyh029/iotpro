const express = require('express');
const router = express.Router();
const LoginHistory = require('../models/LoginHistory');
const { auth, authorize } = require('../middleware/auth');

// Get all login history (superadmin only)
router.get('/', auth, authorize('superadmin'), async (req, res) => {
  try {
    const { page = 1, limit = 50, userId, status, startDate, endDate } = req.query;
    
    const query = {};
    
    if (userId) {
      query.userId = userId;
    }
    
    if (status) {
      query.status = status;
    }
    
    if (startDate || endDate) {
      query.loginTime = {};
      if (startDate) {
        query.loginTime.$gte = new Date(startDate);
      }
      if (endDate) {
        query.loginTime.$lte = new Date(endDate);
      }
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [history, total] = await Promise.all([
      LoginHistory.find(query)
        .populate('userId', 'email username fullName role')
        .sort({ loginTime: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      LoginHistory.countDocuments(query)
    ]);
    
    res.json({
      history,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get login history error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get login history for specific user
router.get('/user/:userId', auth, async (req, res) => {
  try {
    // Users can only view their own history, superadmin can view anyone's
    if (req.user.role !== 'superadmin' && req.user.userId !== req.params.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [history, total] = await Promise.all([
      LoginHistory.find({ userId: req.params.userId })
        .sort({ loginTime: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      LoginHistory.countDocuments({ userId: req.params.userId })
    ]);
    
    res.json({
      history,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get user login history error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get login statistics
router.get('/stats', auth, authorize('superadmin'), async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));
    
    const [totalLogins, successLogins, failedLogins, uniqueUsers] = await Promise.all([
      LoginHistory.countDocuments({ loginTime: { $gte: startDate } }),
      LoginHistory.countDocuments({ loginTime: { $gte: startDate }, status: 'success' }),
      LoginHistory.countDocuments({ loginTime: { $gte: startDate }, status: 'failed' }),
      LoginHistory.distinct('userId', { loginTime: { $gte: startDate } })
    ]);
    
    // Get daily login counts
    const dailyLogins = await LoginHistory.aggregate([
      {
        $match: {
          loginTime: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$loginTime' }
          },
          count: { $sum: 1 },
          success: {
            $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] }
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);
    
    res.json({
      totalLogins,
      successLogins,
      failedLogins,
      uniqueUsers: uniqueUsers.length,
      dailyLogins
    });
  } catch (error) {
    console.error('Get login stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete old login history (superadmin only)
router.delete('/cleanup', auth, authorize('superadmin'), async (req, res) => {
  try {
    const { days = 90 } = req.body;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
    
    const result = await LoginHistory.deleteMany({
      loginTime: { $lt: cutoffDate }
    });
    
    res.json({
      message: `Deleted ${result.deletedCount} old login records`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Cleanup login history error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
