import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage configuration with UUID names
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Preserve properly decoded UTF-8 filename
    try {
      if (file.originalname) {
        file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
      }
    } catch (e) {
      // Keep originalname as-is if decoding fails
    }
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${uuidv4()}${ext}`;
    cb(null, safeName);
  },
});

// Allowed extensions paired with allowed MIME types to prevent extension/MIME spoofing
const ALLOWED_MIME_TYPES = new Set([
  // Images
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  // Videos (supported up to 35 MB for banners/sliders)
  'video/mp4',
  'video/webm',
  'video/quicktime',
  // Documents
  'application/pdf',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.mp4',
  '.webm',
  '.mov',
  '.pdf',
]);

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    const err = new Error(
      `Unsupported media file ('${ext || 'no-ext'}', '${file.mimetype}'). Allowed: JPG, PNG, WEBP, GIF, SVG, MP4, WEBM, MOV, PDF.`
    );
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_MEDIA_TYPE';
    cb(err, false);
  }
};

// Max 35 MB file size
const MAX_SIZE = (parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 35) * 1024 * 1024;

export const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: MAX_SIZE,
    files: 10,
  },
});
