const express = require('express');
const router = express.Router();
const {
  getRentals,
  getRental,
  createRental,
  returnRental,
  getStats
} = require('../controllers/rentalController');
const { protect, authorize } = require('../middleware/auth');
const { uploadRentalPhoto } = require('../config/cloudinary');

// ========== ROUTES WITH PHOTO UPLOAD ==========

// GET stats (admin only) - PINDAH KE ATAS
router.route('/stats/all')
  .get(protect, authorize('admin'), getStats);

// GET all rentals & CREATE rental (dengan upload foto)
router.route('/')
  .get(protect, getRentals)
  .post(protect, uploadRentalPhoto.single('photo'), createRental);

// GET single rental
router.route('/:id')
  .get(protect, getRental);

// RETURN rental (dengan upload foto)
router.route('/:id/return')
  .put(protect, uploadRentalPhoto.single('photo'), returnRental);

module.exports = router;