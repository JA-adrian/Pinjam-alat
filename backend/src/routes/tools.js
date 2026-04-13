const express = require('express');
const {
  getTools,
  getTool,
  createTool,
  updateTool,
  deleteTool
} = require('../controllers/toolController');
const { protect, authorize } = require('../middleware/auth');
const { uploadToolImage } = require('../config/cloudinary'); // Import upload middleware

const router = express.Router();

// Public routes
router.get('/', getTools);
router.get('/:id', getTool);

// Admin only routes - TAMBAHKAN uploadToolImage.single('image')
router.post('/', protect, authorize('admin'), uploadToolImage.single('image'), createTool);
router.put('/:id', protect, authorize('admin'), uploadToolImage.single('image'), updateTool);
router.delete('/:id', protect, authorize('admin'), deleteTool);

module.exports = router;