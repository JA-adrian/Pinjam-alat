const express = require('express');
const {
  register,
  login,
  getMe,
  getUsers,
  changeUserRole
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/users', protect, authorize('admin'), getUsers);
router.put('/users/:id/role', protect, authorize('admin'), changeUserRole);

module.exports = router;