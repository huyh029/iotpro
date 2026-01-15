const mongoose = require('mongoose');

const loginHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  email: {
    type: String,
    required: true
  },
  username: {
    type: String
  },
  loginTime: {
    type: Date,
    default: Date.now,
    index: true
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  browser: {
    type: String
  },
  os: {
    type: String
  },
  device: {
    type: String
  },
  status: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success'
  },
  failReason: {
    type: String
  }
}, {
  timestamps: true
});

// Index for efficient queries
loginHistorySchema.index({ userId: 1, loginTime: -1 });
loginHistorySchema.index({ loginTime: -1 });

module.exports = mongoose.model('LoginHistory', loginHistorySchema);
