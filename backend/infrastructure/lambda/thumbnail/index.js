/**
 * Lambda Thumbnail Generator
 *
 * Trigger:  S3 PutObject on uploads/videos/originals/**
 * Runtime:  Node.js 18.x
 * Layers:   FFmpeg Lambda Layer (e.g. arn:aws:lambda:eu-central-1:145263030:layer:AWSLambda-Node-FFmpeg:1)
 * Env vars: BUCKET_NAME, THUMB_QUALITY (default 85)
 *
 * Deploy:
 *   zip -r thumbnail.zip index.js node_modules
 *   aws lambda create-function --function-name artbridge-thumbnail \
 *     --runtime nodejs18.x --handler index.handler \
 *     --zip-file fileb://thumbnail.zip \
 *     --role arn:aws:iam::ACCOUNT_ID:role/lambda-s3-role \
 *     --layers <FFmpeg-layer-ARN> \
 *     --timeout 60 --memory-size 1024 \
 *     --environment Variables="{BUCKET_NAME=artbridge-prod}"
 */

const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3')
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const os = require('os')
const { Readable } = require('stream')

const s3 = new S3Client({ region: process.env.AWS_REGION || 'eu-central-1' })
const BUCKET = process.env.BUCKET_NAME
const THUMB_QUALITY = process.env.THUMB_QUALITY || '85'

/**
 * Stream S3 object body to a local temp file.
 */
async function downloadToTmp(bucket, key) {
  const tmpPath = path.join(os.tmpdir(), `video_${Date.now()}.mp4`)
  const { Body } = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
  const writeStream = fs.createWriteStream(tmpPath)
  await new Promise((resolve, reject) => {
    Readable.from(Body).pipe(writeStream).on('finish', resolve).on('error', reject)
  })
  return tmpPath
}

/**
 * Use FFmpeg to extract a frame at timemarkSeconds, resize to 720x405.
 */
function extractFrame(videoPath, outputPath, timemarkSeconds = 3) {
  // FFmpeg binary is provided by the Lambda Layer at /opt/bin/ffmpeg
  const ffmpegBin = process.env.FFMPEG_PATH || '/opt/bin/ffmpeg'
  execSync(
    `${ffmpegBin} -ss ${timemarkSeconds} -i "${videoPath}" -vframes 1 -vf "scale=720:405:force_original_aspect_ratio=decrease,pad=720:405:(ow-iw)/2:(oh-ih)/2" -q:v 2 "${outputPath}" -y`,
    { stdio: 'pipe' }
  )
}

exports.handler = async (event) => {
  for (const record of event.Records) {
    const bucket = record.s3.bucket.name
    const videoKey = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '))

    // Only process originals
    if (!videoKey.startsWith('uploads/videos/originals/')) continue

    // Derive thumbnail key: uploads/videos/originals/{userId}/{uuid}.mp4
    //                    → uploads/videos/thumbnails/{userId}/{uuid}_thumb.jpg
    const parts = videoKey.split('/')
    const userId = parts[3]
    const filename = path.basename(videoKey, path.extname(videoKey))
    const thumbKey = `uploads/videos/thumbnails/${userId}/${filename}_thumb.jpg`

    const videoTmpPath = await downloadToTmp(bucket, videoKey)
    const thumbTmpPath = path.join(os.tmpdir(), `thumb_${Date.now()}.jpg`)

    try {
      extractFrame(videoTmpPath, thumbTmpPath)

      const thumbBuffer = fs.readFileSync(thumbTmpPath)
      await s3.send(
        new PutObjectCommand({
          Bucket: BUCKET || bucket,
          Key: thumbKey,
          Body: thumbBuffer,
          ContentType: 'image/jpeg',
        })
      )

      console.log(`[THUMBNAIL] Created: ${thumbKey}`)
    } finally {
      // Clean up temp files
      try { fs.unlinkSync(videoTmpPath) } catch {}
      try { fs.unlinkSync(thumbTmpPath) } catch {}
    }
  }

  return { statusCode: 200, body: 'OK' }
}
