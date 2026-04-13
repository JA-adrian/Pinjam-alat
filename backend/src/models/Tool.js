const mongoose = require('mongoose');

const ToolSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Nama alat harus diisi'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Deskripsi harus diisi']
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Kategori harus diisi']
  },
  totalStock: {
    type: Number,
    required: [true, 'Stok total harus diisi'],
    min: 0
  },
  availableStock: {
    type: Number,
    required: true,
    min: 0
  },
  image: {
    type: String,
    default: 'https://via.placeholder.com/400x300?text=No+Image'
  },
  condition: {
    type: String,
    enum: ['baik', 'rusak ringan', 'perlu perbaikan'],
    default: 'baik'
  },
  location: {
    type: String,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Tool', ToolSchema);