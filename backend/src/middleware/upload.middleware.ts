import multer from 'multer';
import { Request } from 'express';

const storage = multer.memoryStorage();

const imageFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Sadece jpg, jpeg, png ve webp formatındaki fotoğraflar kabul edilmektedir.'));
  }
};

const videoFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedMimeTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo']; // quicktime is mov, x-msvideo is avi
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Sadece mp4, mov ve avi formatındaki videolar kabul edilmektedir.'));
  }
};

const limits = {
  image: 10 * 1024 * 1024, // 10MB
  video: 100 * 1024 * 1024 // 100MB
};

export const uploadSingleImage = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: limits.image }
}).single('image');

export const uploadMultipleImages = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: limits.image }
}).array('images', 5);

export const uploadSingleVideo = multer({
  storage,
  fileFilter: videoFilter,
  limits: { fileSize: limits.video }
}).single('video');
