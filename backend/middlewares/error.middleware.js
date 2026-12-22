const multer = require('multer');
const { MAX_PRODUCT_IMAGES } = require('./upload.middleware');

const notFoundHandler = (req, res, next) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
};

const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Ukuran setiap foto maksimal 5 MB.'
      : err.code === 'LIMIT_UNEXPECTED_FILE'
        ? `Jumlah foto melebihi batas (maks. ${MAX_PRODUCT_IMAGES}) atau nama field upload tidak sesuai.`
        : 'Upload foto tidak valid.';
    return res.status(status).json({ error: message });
  }

  if (err.message === 'Hanya file gambar!') {
    return res.status(400).json({ error: err.message });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
};

module.exports = { notFoundHandler, errorHandler };
