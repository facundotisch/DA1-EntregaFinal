const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '../../uploads/products');
const MAX_MB = Number(process.env.MAX_FILE_SIZE_MB) || 5;
const MAX_PHOTOS = 6;

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const userId = req.user?.id || 'unknown';
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${userId}_${Date.now()}_${file.fieldname}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Solo se permiten imágenes (JPG, PNG, WEBP) o documentos PDF'), false);
};

const uploadProductPhotos = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_MB * 1024 * 1024,
    files: 20,
  },
}).fields([
  { name: 'photos', maxCount: 15 },
  { name: 'documento_origen', maxCount: 5 },
]);

module.exports = { uploadProductPhotos, MAX_PHOTOS, UPLOAD_DIR };
