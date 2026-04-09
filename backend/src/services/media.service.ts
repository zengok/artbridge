interface UploadResult {
  url: string;
  publicId: string;
  format: string;
  width?: number;
  height?: number;
  bytes: number;
  thumbnailUrl?: string;
  mediaType: 'image' | 'video';
}

const isCloudinaryConfigured = (): boolean => {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
};

const mockUpload = async (
  file: Express.Multer.File,
  folder: string
): Promise<UploadResult> => {
  console.log('[MEDIA] Mock upload mode - using placeholder URLs');
  
  const timestamp = Date.now();
  const randomSeed = Math.floor(Math.random() * 10000);
  const isVideo = file.mimetype.startsWith('video/');
  
  if (isVideo) {
    return {
      url: `https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4`,
      publicId: `mock_video_${timestamp}`,
      format: 'mp4',
      bytes: file.size,
      thumbnailUrl: `https://picsum.photos/seed/${randomSeed}/800/600`,
      mediaType: 'video',
    };
  }
  
  const artImages = [
    `https://picsum.photos/seed/${randomSeed}/1080/1080`,
    `https://picsum.photos/seed/${randomSeed + 1}/800/1200`,
    `https://picsum.photos/seed/${randomSeed + 2}/1200/800`,
  ];
  
  const imageUrl = artImages[Math.floor(Math.random() * artImages.length)];
  
  return {
    url: imageUrl,
    publicId: `mock_image_${timestamp}`,
    format: 'jpg',
    width: 1080,
    height: 1080,
    bytes: file.size,
    thumbnailUrl: `https://picsum.photos/seed/${randomSeed}/400/400`,
    mediaType: 'image',
  };
};

const cloudinaryUpload = async (
  file: Express.Multer.File,
  folder: string
): Promise<UploadResult> => {
  const { v2: cloudinary } = await import('cloudinary');
  
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  
  const isVideo = file.mimetype.startsWith('video/');
  
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `artbridge/${folder}`,
        resource_type: isVideo ? 'video' : 'image',
        transformation: isVideo
          ? [{ quality: 'auto', fetch_format: 'mp4' }]
          : [
              { width: 1080, crop: 'limit' },
              { quality: 'auto', fetch_format: 'auto' },
            ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Upload failed'));
          return;
        }
        
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          thumbnailUrl: isVideo
            ? cloudinary.url(result.public_id + '.jpg', {
                resource_type: 'video',
                transformation: [
                  { width: 400, height: 400, crop: 'fill' },
                  { start_offset: '1' },
                ],
              })
            : cloudinary.url(result.public_id, {
                transformation: [
                  { width: 400, height: 400, crop: 'fill' },
                  { quality: 'auto', fetch_format: 'auto' },
                ],
              }),
          mediaType: isVideo ? 'video' : 'image',
        });
      }
    );
    
    uploadStream.end(file.buffer);
  });
};

export const uploadMedia = async (
  file: Express.Multer.File,
  folder: string = 'posts'
): Promise<UploadResult> => {
  if (isCloudinaryConfigured()) {
    try {
      return await cloudinaryUpload(file, folder);
    } catch (error) {
      console.error('[MEDIA] Cloudinary upload failed, falling back to mock:', error);
      return mockUpload(file, folder);
    }
  }
  
  return mockUpload(file, folder);
};

export const deleteMedia = async (publicId: string): Promise<void> => {
  if (!isCloudinaryConfigured() || publicId.startsWith('mock_')) {
    console.log('[MEDIA] Skipping delete (mock or not configured)');
    return;
  }
  
  const { v2: cloudinary } = await import('cloudinary');
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  
  await cloudinary.uploader.destroy(publicId);
};

export default {
  uploadMedia,
  deleteMedia,
  isCloudinaryConfigured,
};
