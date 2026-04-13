import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

const isS3Configured = (): boolean => {
  return !!(
    process.env.AWS_REGION &&
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_S3_BUCKET
  );
};

const getS3Client = (): S3Client => {
  return new S3Client({
    region: process.env.AWS_REGION!,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });
};

export interface PresignedUploadResult {
  uploadUrl: string;
  fileKey: string;
  publicUrl: string;
  expiresIn: number;
}

export interface MediaMetadata {
  mediaType: 'image' | 'video';
  format: string;
  size: number;
}

// Desteklenen formatlar ve boyut limitleri
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const ALLOWED_VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
};

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB

export const validateMediaType = (
  contentType: string,
  fileSize: number
): { valid: boolean; error?: string; mediaType?: 'image' | 'video'; format?: string } => {
  const imageFormat = ALLOWED_IMAGE_TYPES[contentType];
  const videoFormat = ALLOWED_VIDEO_TYPES[contentType];

  if (!imageFormat && !videoFormat) {
    const allowed = [
      ...Object.keys(ALLOWED_IMAGE_TYPES),
      ...Object.keys(ALLOWED_VIDEO_TYPES),
    ].join(', ');
    return {
      valid: false,
      error: `Desteklenmeyen dosya formatı. İzin verilenler: ${allowed}`,
    };
  }

  if (imageFormat) {
    if (fileSize > MAX_IMAGE_SIZE) {
      return {
        valid: false,
        error: `Fotoğraf boyutu 10MB'dan büyük olamaz. Yüklenen: ${(fileSize / 1024 / 1024).toFixed(1)}MB`,
      };
    }
    return { valid: true, mediaType: 'image', format: imageFormat };
  }

  // Video
  if (fileSize > MAX_VIDEO_SIZE) {
    return {
      valid: false,
      error: `Video boyutu 100MB'dan büyük olamaz. Yüklenen: ${(fileSize / 1024 / 1024).toFixed(1)}MB`,
    };
  }
  return { valid: true, mediaType: 'video', format: videoFormat };
};

/**
 * Doğrudan S3 yüklemesi için presigned URL üret
 * Mobil client bu URL'ye PUT ile dosyayı gönderir
 */
export const generatePresignedUploadUrl = async (
  userId: string,
  contentType: string,
  fileSize: number,
  folder: string = 'posts'
): Promise<PresignedUploadResult> => {
  const validation = validateMediaType(contentType, fileSize);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const fileKey = `artbridge/${folder}/${userId}/${crypto.randomUUID()}.${validation.format}`;
  const bucket = process.env.AWS_S3_BUCKET!;
  const region = process.env.AWS_REGION!;

  const client = getS3Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: fileKey,
    ContentType: contentType,
    ContentLength: fileSize,
    Metadata: {
      userId,
      mediaType: validation.mediaType!,
      uploadedAt: new Date().toISOString(),
    },
  });

  const expiresIn = 900; // 15 dakika
  const uploadUrl = await getSignedUrl(client, command, { expiresIn });

  const publicUrl = `https://${bucket}.s3.${region}.amazonaws.com/${fileKey}`;

  return {
    uploadUrl,
    fileKey,
    publicUrl,
    expiresIn,
  };
};

/**
 * S3'ten dosya sil
 */
export const deleteFromS3 = async (fileKey: string): Promise<void> => {
  if (!isS3Configured()) {
    console.log('[S3] Silme atlandı (yapılandırılmamış)');
    return;
  }

  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET!,
      Key: fileKey,
    })
  );
};

/**
 * Thumbnail URL oluştur (FFmpeg Lambda tarafından oluşturulduğunu varsayar)
 * Lambda tetiklendiğinde video key'inden thumbnail üretir ve -thumb.jpg ekleyerek kaydeder
 */
export const getThumbnailUrl = (fileKey: string, mediaType: 'image' | 'video'): string => {
  const bucket = process.env.AWS_S3_BUCKET!;
  const region = process.env.AWS_REGION!;
  const baseUrl = `https://${bucket}.s3.${region}.amazonaws.com`;

  if (mediaType === 'video') {
    // Lambda fonksiyonu video yüklendiğinde otomatik thumbnail üretir
    // Key: artbridge/posts/userId/uuid.mp4 → artbridge/thumbs/userId/uuid.jpg
    const thumbKey = fileKey
      .replace('/posts/', '/thumbs/')
      .replace(/\.(mp4|mov)$/, '.jpg');
    return `${baseUrl}/${thumbKey}`;
  }

  // Fotoğraflar için kendisi thumbnail
  return `${baseUrl}/${fileKey}`;
};

export default {
  isS3Configured,
  generatePresignedUploadUrl,
  deleteFromS3,
  getThumbnailUrl,
  validateMediaType,
};
