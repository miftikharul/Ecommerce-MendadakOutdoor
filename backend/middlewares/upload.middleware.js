const multer = require('multer');
const path = require('path');
const fs = require('fs');

const MAX_PRODUCT_IMAGES = 20;

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Hanya file gambar!'), false);
  }
});

module.exports = { upload, uploadDir, MAX_PRODUCT_IMAGES };