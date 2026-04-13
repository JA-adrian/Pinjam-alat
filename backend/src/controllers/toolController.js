const Tool = require('../models/Tool');
const Category = require('../models/Category');
const { cloudinary } = require('../config/cloudinary');

// @desc    Get all tools
// @route   GET /api/tools
// @access  Public
exports.getTools = async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = {};

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Search by name or description
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const tools = await Tool.find(query).populate('category', 'name');

    res.status(200).json({
      success: true,
      count: tools.length,
      data: tools
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single tool
// @route   GET /api/tools/:id
// @access  Public
exports.getTool = async (req, res) => {
  try {
    const tool = await Tool.findById(req.params.id).populate('category', 'name description');

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: 'Alat tidak ditemukan'
      });
    }

    res.status(200).json({
      success: true,
      data: tool
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new tool
// @route   POST /api/tools
// @access  Private/Admin
exports.createTool = async (req, res) => {
  try {
    console.log('Create Tool - Body:', req.body);
    console.log('Create Tool - File:', req.file);

    const { name, description, category, totalStock, condition, location } = req.body;

    // Validasi input
    if (!name || !description || !category || !totalStock) {
      return res.status(400).json({
        success: false,
        message: 'Nama, deskripsi, kategori, dan stok harus diisi'
      });
    }

    // Check if category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan'
      });
    }

    // Prepare tool data
    const toolData = {
      name,
      description,
      category,
      totalStock: parseInt(totalStock),
      availableStock: parseInt(totalStock),
      condition: condition || 'baik',
      location: location || ''
    };

    // Handle image - prioritas: file upload > URL manual
    if (req.file) {
      // Jika upload file via Cloudinary
      toolData.image = req.file.path;
      console.log('Image uploaded to Cloudinary:', req.file.path);
    } else if (req.body.image) {
      // Jika kirim URL manual
      toolData.image = req.body.image;
      console.log('Using manual URL:', req.body.image);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Gambar alat wajib diupload'
      });
    }

    // Create tool
    const tool = await Tool.create(toolData);
    await tool.populate('category', 'name');

    res.status(201).json({
      success: true,
      data: tool
    });
  } catch (error) {
    console.error('Error creating tool:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update tool
// @route   PUT /api/tools/:id
// @access  Private/Admin
exports.updateTool = async (req, res) => {
  try {
    console.log('Update Tool - Body:', req.body);
    console.log('Update Tool - File:', req.file);

    let tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: 'Alat tidak ditemukan'
      });
    }

    // If updating category, check if it exists
    if (req.body.category) {
      const categoryExists = await Category.findById(req.body.category);
      if (!categoryExists) {
        return res.status(404).json({
          success: false,
          message: 'Kategori tidak ditemukan'
        });
      }
    }

    // Prepare update data
    const updateData = { ...req.body };

    // Convert totalStock to number if exists
    if (updateData.totalStock) {
      updateData.totalStock = parseInt(updateData.totalStock);
      
      // Update availableStock proportionally
      const diff = updateData.totalStock - tool.totalStock;
      updateData.availableStock = tool.availableStock + diff;
      
      // Ensure availableStock is not negative
      if (updateData.availableStock < 0) {
        updateData.availableStock = 0;
      }
    }

    // Handle image update
    if (req.file) {
      // Hapus gambar lama dari Cloudinary (jika ada)
      if (tool.image && tool.image.includes('cloudinary')) {
        try {
          // Extract public_id from Cloudinary URL
          const urlParts = tool.image.split('/');
          const publicIdWithExt = urlParts.slice(-2).join('/'); // e.g., "tools/abc123.jpg"
          const publicId = publicIdWithExt.split('.')[0]; // Remove extension
          
          await cloudinary.uploader.destroy(publicId);
          console.log('Old image deleted from Cloudinary:', publicId);
        } catch (err) {
          console.log('Error deleting old image:', err);
        }
      }
      
      // Set new image
      updateData.image = req.file.path;
      console.log('New image uploaded:', req.file.path);
    } else if (req.body.image && req.body.image !== tool.image) {
      // Update dengan URL baru (manual)
      updateData.image = req.body.image;
      console.log('Updated with manual URL:', req.body.image);
    }

    // Update tool
    tool = await Tool.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    }).populate('category', 'name');

    res.status(200).json({
      success: true,
      data: tool
    });
  } catch (error) {
    console.error('Error updating tool:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete tool
// @route   DELETE /api/tools/:id
// @access  Private/Admin
exports.deleteTool = async (req, res) => {
  try {
    const tool = await Tool.findById(req.params.id);

    if (!tool) {
      return res.status(404).json({
        success: false,
        message: 'Alat tidak ditemukan'
      });
    }

    // Hapus gambar dari Cloudinary (jika ada)
    if (tool.image && tool.image.includes('cloudinary')) {
      try {
        // Extract public_id from Cloudinary URL
        const urlParts = tool.image.split('/');
        const publicIdWithExt = urlParts.slice(-2).join('/');
        const publicId = publicIdWithExt.split('.')[0];
        
        await cloudinary.uploader.destroy(publicId);
        console.log('Image deleted from Cloudinary:', publicId);
      } catch (err) {
        console.log('Error deleting image:', err);
      }
    }

    await tool.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Alat berhasil dihapus'
    });
  } catch (error) {
    console.error('Error deleting tool:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};