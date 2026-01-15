const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.register = async (data) => {
  const { username, email, password, fullName, phone, address, role } = data;

  // Check if user exists
  const existingUser = await User.findOne({ 
    $or: [{ email }, { username }] 
  });
  
  if (existingUser) {
    throw new Error('User already exists');
  }

  // Create user
  const user = new User({
    username,
    email,
    password,
    fullName,
    phone,
    address,
    role: role || 'user',
    isActive: true
  });

  await user.save();

  // Generate token
  const token = jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  return {
    message: 'Register success',
    token,
    user: {
      id: user._id,
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      phone: user.phone,
      address: user.address
    }
  };
};

exports.login = async (data) => {
  const { username, password } = data;

  const user = await User.findOne({ username });
  if (!user) {
    throw new Error('Invalid credentials');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new Error('Invalid credentials');
  }

  if (!user.isActive) {
    throw new Error('Account is deactivated');
  }

  const token = jwt.sign(
    { userId: user._id, role: user.role },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  return {
    message: 'Login success',
    token,
    user: {
      id: user._id,
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
      phone: user.phone,
      address: user.address
    }
  };
};
