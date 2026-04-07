import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';
import logger from '../utils/logger';

// Mock mode if Cloudinary is not configured
const isCloudinaryConfigured = !!process.env.CLOUDINARY_CLOUD_NAME;

if (!isCloudinaryConfigured) {
  logger.warn('Cloudinary ayarları bulunamadı. Medya yükleme işlemleri MOCK modda çalışacak.');
}

export const uploadImage = async (file: Buffer, folder: string): Promise<UploadApiResponse> => {
  if (!isCloudinaryConfigured) {
    return mockUploadResult(folder, 'image', 'jpg', 1080, 720);
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        format: 'auto',
        quality: 'auto',
        width: 1080,
        crop: 'limit',
      },
      (error, result) => {
        if (error) return reject(error);
        if (result) resolve(result);
      }
    );

    const stream = Readable.from(file);
    stream.pipe(uploadStream);
  });
};

export const uploadVideo = async (file: Buffer, folder: string): Promise<UploadApiResponse> => {
  if (!isCloudinaryConfigured) {
    return mockUploadResult(folder, 'video', 'mp4', 720, 1280);
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'video',
        format: 'mp4',
        quality: 'auto',
        height: 720,
        crop: 'limit',
      },
      (error, result) => {
        if (error) return reject(error);
        if (result) resolve(result);
      }
    );

    const stream = Readable.from(file);
    stream.pipe(uploadStream);
  });
};

export const deleteMedia = async (publicId: string, resourceType: 'image' | 'video' = 'image'): Promise<void> => {
  if (!isCloudinaryConfigured) {
    logger.info(`Mock delete: ${publicId}`);
    return;
  }

  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
};

export const generateThumbnail = (publicId: string): string => {
  if (!isCloudinaryConfigured) {
    return `https://via.placeholder.com/400x400.png?text=Mock+Thumbnail`;
  }
  
  return cloudinary.url(publicId, {
    resource_type: 'video',
    start_offset: "1",
    width: 400,
    height: 400,
    crop: 'fill',
    format: 'jpg'
  });
};

// Helper for Mock responses
function mockUploadResult(folder: string, resourceType: "image" | "video" | "raw" | "auto", format: string, width: number, height: number): UploadApiResponse {
  const publicId = `${folder}/mock_${Date.now()}`;
  return {
    public_id: publicId,
    version: 1,
    signature: 'mock_sig',
    width,
    height,
    format,
    resource_type: resourceType,
    created_at: new Date().toISOString(),
    tags: [],
    pages: 1,
    bytes: 100000,
    type: 'upload',
    etag: 'mockEtag',
    placeholder: false,
    url: `https://via.placeholder.com/${width}x${height}.${format}?text=Mock+${resourceType}`,
    secure_url: `https://via.placeholder.com/${width}x${height}.${format}?text=Mock+${resourceType}`,
    folder,
    original_filename: 'mock_file',
    api_key: 'mock_key'
  } as any as UploadApiResponse;
}
