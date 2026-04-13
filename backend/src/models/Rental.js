const mongoose = require('mongoose');

const RentalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  tool: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tool',
    required: true
  },
  quantity: {
    type: Number,
    required: [true, 'Jumlah harus diisi'],
    min: 1
  },
  borrowDate: {
    type: Date,
    required: [true, 'Tanggal pinjam harus diisi'],
    default: Date.now
  },
  returnDueDate: {
    type: Date,
    required: [true, 'Tanggal kembali harus diisi']
  },
  actualReturnDate: {
    type: Date
  },
  status: {
    type: String,
    enum: ['dipinjam', 'dikembalikan', 'terlambat'],
    default: 'dipinjam'
  },
  notes: {
    type: String,
    trim: true
  },
  lateFee: {
    type: Number,
    default: 0
  },
  // ============ FOTO (UPDATE INI) ============
  borrowPhoto: {
    url: {
      type: String
      // ❌ HAPUS required: true
    },
    public_id: {
      type: String
    }
  },
  returnPhoto: {
    url: {
      type: String
    },
    public_id: {
      type: String
    }
  },
  // ===========================================
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Method untuk cek apakah terlambat
RentalSchema.methods.checkIfLate = function() {
  if (this.status === 'dipinjam' && new Date() > this.returnDueDate) {
    return true;
  }
  return false;
};

// Method untuk hitung berapa hari terlambat
RentalSchema.methods.calculateLateDays = function() {
  if (this.status === 'dikembalikan' && this.actualReturnDate > this.returnDueDate) {
    const diffTime = Math.abs(this.actualReturnDate - this.returnDueDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  } else if (this.status === 'dipinjam' && new Date() > this.returnDueDate) {
    const diffTime = Math.abs(new Date() - this.returnDueDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
};

module.exports = mongoose.model('Rental', RentalSchema);