const authService = require('../services/auth.service');

const register = async (req, res) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  } catch (error) {
    console.error('Register controller error:', error.message);
    if (error.message === 'User already exists') {
      return res.status(400).json({ message: 'Tên đăng nhập hoặc email đã tồn tại' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const login = async (req, res) => {
  try {
    console.log('🔐 Login attempt:', req.body.username);
    const result = await authService.login(req.body);
    console.log('✅ Login success:', req.body.username);
    res.json(result);
  } catch (error) {
    console.error('❌ Login controller error:', error.message);
    if (error.message === 'Invalid credentials') {
      return res.status(401).json({ message: 'Sai tên đăng nhập hoặc mật khẩu' });
    }
    if (error.message === 'Account is deactivated') {
      return res.status(401).json({ message: 'Tài khoản đã bị khóa' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  register,
  login
};
