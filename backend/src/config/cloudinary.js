const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// Konfigurasi Cloudinary dengan credential dari .env
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Setup storage untuk foto peminjaman (TETAP ADA)
const rentalStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'rentals', // Nama folder di Cloudinary
    allowed_formats: ['jpg', 'jpeg', 'png'], // Format yang diizinkan
    transformation: [{ width: 800, height: 800, crop: 'limit' }] // Auto resize max 800x800
  }
});

// Setup multer dengan storage Cloudinary untuk rentals (TETAP ADA)
const uploadRentalPhoto = multer({
  storage: rentalStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // Maksimal 5MB
  },
  fileFilter: (req, file, cb) => {
    // Validasi tipe file
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('File harus berupa gambar (jpg, jpeg, png)'), false);
    }
  }
});
// Setup storage untuk foto tools
const toolStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'tools', // Nama folder di Cloudinary untuk tools
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], // Format yang diizinkan
    transformation: [{ width: 800, height: 600, crop: 'limit' }] // Auto resize max 800x600
  }
});

// Setup multer dengan storage Cloudinary untuk tools
const uploadToolImage = multer({
  storage: toolStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // Maksimal 5MB
  },
  fileFilter: (req, file, cb) => {
    // Validasi tipe file
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('File harus berupa gambar (jpg, jpeg, png, webp)'), false);
    }
  }
});

module.exports = { 
  cloudinary, 
  uploadRentalPhoto,
  uploadToolImage
};