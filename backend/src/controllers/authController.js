const User = require('../models/User');

exports.register = async (req, res) => {
  try {
    const { name, nis, kelas, email, password, phone, address } = req.body;
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'Email sudah terdaftar' });
    }
    user = await User.findOne({ nis });
    if (user) {
      return res.status(400).json({ success: false, message: 'NIS sudah terdaftar' });
    }
    user = await User.create({ name, nis, kelas, email, password, phone, address });
    const token = user.getSignedJwtToken();
    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, nis: user.nis, kelas: user.kelas, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password harus diisi' });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }
    const token = user.getSignedJwtToken();
    res.status(200).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, nis: user.nis, kelas: user.kelas, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.status(200).json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.changeUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role tidak valid' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: false }
    ).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    res.status(200).json({
      success: true,
      message: `Role berhasil diubah menjadi ${role}`,
      data: user
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};