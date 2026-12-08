import path from 'node:path';
import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.txt',
  '.md',
  '.markdown',
  '.csv',
  '.json',
  '.log',
]);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/csv',
  'application/json',
  'text/json',
]);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isAllowedExt = ALLOWED_EXTENSIONS.has(ext);
  const isAllowedMime =
    ALLOWED_MIME_TYPES.has(file.mimetype) || file.mimetype?.startsWith('text/');

  if (!isAllowedExt || !isAllowedMime) {
    const err = new Error(
      'Unsupported file type. Allowed formats: PDF, TXT, MD, CSV, and JSON (images are not supported).'
    );
    err.statusCode = 400;
    return cb(err, false);
  }
  cb(null, true);
};

export const uploadDocument = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});
