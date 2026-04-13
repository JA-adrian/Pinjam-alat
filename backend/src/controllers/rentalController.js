const Rental = require('../models/Rental');
const Tool = require('../models/Tool');
const { cloudinary } = require('../config/cloudinary');

// @desc    Get all rentals (Admin) or user rentals
// @route   GET /api/rentals
// @access  Private
exports.getRentals = async (req, res) => {
  try {
    const { status } = req.query;
    let query = {};

    if (req.user.role !== 'admin') {
      query.user = req.user.id;
    }

    if (status && status !== 'semua') {
      query.status = status;
    }

    const rentals = await Rental.find(query)
      .populate('user', 'name email phone')
      .populate('tool', 'name category')
      .populate({
        path: 'tool',
        populate: { path: 'category', select: 'name' }
      })
      .sort('-createdAt');

    for (let rental of rentals) {
      if (rental.checkIfLate() && rental.status === 'dipinjam') {
        rental.status = 'terlambat';
        await rental.save();
      }
    }

    const sanitizedRentals = rentals.map(rental => {
      const rentalObj = rental.toObject();
      
      if (!rentalObj.borrowPhoto) {
        rentalObj.borrowPhoto = { url: null, public_id: null };
      }
      
      if (!rentalObj.returnPhoto) {
        rentalObj.returnPhoto = { url: null, public_id: null };
      }
      
      return rentalObj;
    });

    res.status(200).json({
      success: true,
      count: sanitizedRentals.length,
      data: sanitizedRentals
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single rental
// @route   GET /api/rentals/:id
// @access  Private
exports.getRental = async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('tool', 'name description category')
      .populate({
        path: 'tool',
        populate: { path: 'category', select: 'name' }
      });

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: 'Peminjaman tidak ditemukan'
      });
    }

    if (rental.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses'
      });
    }

    const rentalObj = rental.toObject();
    
    if (!rentalObj.borrowPhoto) {
      rentalObj.borrowPhoto = { url: null, public_id: null };
    }
    
    if (!rentalObj.returnPhoto) {
      rentalObj.returnPhoto = { url: null, public_id: null };
    }

    res.status(200).json({
      success: true,
      data: rentalObj
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new rental
// @route   POST /api/rentals
// @access  Private
exports.createRental = async (req, res) => {
  try {
    const { tool, quantity, returnDueDate, notes } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Foto dokumentasi wajib diupload'
      });
    }

    const toolExists = await Tool.findById(tool);
    if (!toolExists) {
      await cloudinary.uploader.destroy(req.file.filename);
      return res.status(404).json({
        success: false,
        message: 'Alat tidak ditemukan'
      });
    }

    if (toolExists.availableStock < quantity) {
      await cloudinary.uploader.destroy(req.file.filename);
      return res.status(400).json({
        success: false,
        message: `Stok tidak cukup. Tersedia: ${toolExists.availableStock}`
      });
    }

    const rental = await Rental.create({
      user: req.user.id,
      tool,
      quantity,
      returnDueDate,
      notes,
      borrowPhoto: {
        url: req.file.path,
        public_id: req.file.filename
      }
    });

    toolExists.availableStock -= quantity;
    await toolExists.save();

    const populatedRental = await Rental.findById(rental._id)
      .populate('user', 'name email')
      .populate('tool', 'name');

    res.status(201).json({
      success: true,
      data: populatedRental
    });
  } catch (error) {
    if (req.file) {
      await cloudinary.uploader.destroy(req.file.filename);
    }
    
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Return rental
// @route   PUT /api/rentals/:id/return
// @access  Private
exports.returnRental = async (req, res) => {
  try {
    let rental = await Rental.findById(req.params.id);

    if (!rental) {
      if (req.file) {
        await cloudinary.uploader.destroy(req.file.filename);
      }
      return res.status(404).json({
        success: false,
        message: 'Peminjaman tidak ditemukan'
      });
    }

    if (rental.user.toString() !== req.user.id && req.user.role !== 'admin') {
      if (req.file) {
        await cloudinary.uploader.destroy(req.file.filename);
      }
      return res.status(403).json({
        success: false,
        message: 'Tidak memiliki akses'
      });
    }

    if (rental.status === 'dikembalikan') {
      if (req.file) {
        await cloudinary.uploader.destroy(req.file.filename);
      }
      return res.status(400).json({
        success: false,
        message: 'Alat sudah dikembalikan'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Foto dokumentasi pengembalian wajib diupload'
      });
    }

    rental.actualReturnDate = new Date();
    rental.status = 'dikembalikan';
    rental.returnPhoto = {
      url: req.file.path,
      public_id: req.file.filename
    };

    const lateDays = rental.calculateLateDays();
    if (lateDays > 0) {
      rental.lateFee = lateDays * 10000;
    }

    await rental.save();

    const tool = await Tool.findById(rental.tool);
    tool.availableStock += rental.quantity;
    await tool.save();

    const populatedRental = await Rental.findById(rental._id)
      .populate('user', 'name email')
      .populate('tool', 'name');

    res.status(200).json({
      success: true,
      data: populatedRental
    });
  } catch (error) {
    if (req.file) {
      await cloudinary.uploader.destroy(req.file.filename);
    }
    
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get rental statistics
// @route   GET /api/rentals/stats
// @access  Private/Admin
exports.getStats = async (req, res) => {
  try {
    const totalRentals = await Rental.countDocuments();
    const activeRentals = await Rental.countDocuments({ status: 'dipinjam' });
    const lateRentals = await Rental.countDocuments({ status: 'terlambat' });
    const returnedRentals = await Rental.countDocuments({ status: 'dikembalikan' });

    res.status(200).json({
      success: true,
      data: {
        total: totalRentals,
        active: activeRentals,
        late: lateRentals,
        returned: returnedRentals
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};