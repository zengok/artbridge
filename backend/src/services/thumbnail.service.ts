import path from 'path'
import os from 'os'
import fs from 'fs/promises'
import ffmpeg from 'fluent-ffmpeg'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VideoMetadata {
  duration: number   // seconds
  width: number
  height: number
  fps: number
  codec: string
  sizeBytes: number
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Operation timed out after ${ms}ms`)), ms)
    ),
  ])
}

// ─── Generate Thumbnail (Dev — Local FFmpeg) ──────────────────────────────────

/**
 * Generates a JPEG thumbnail from a local video file.
 * Requires FFmpeg to be installed on the host machine.
 *
 * @param videoPath  Absolute path to the source video file
 * @param outputPath Absolute path for the output JPEG thumbnail (must end in .jpg)
 * @param timemarkSeconds  Timestamp (seconds) to capture the frame (default: 3s)
 * @returns Absolute path to the generated thumbnail
 */
export function generateVideoThumbnail(
  videoPath: string,
  outputPath: string,
  timemarkSeconds = 3
): Promise<string> {
  return new Promise((resolve, reject) => {
    const dir = path.dirname(outputPath)
    const filename = path.basename(outputPath)

    ffmpeg(videoPath)
      .on('error', (err) => reject(new Error(`FFmpeg thumbnail error: ${err.message}`)))
      .on('end', () => resolve(outputPath))
      .screenshots({
        timestamps: [timemarkSeconds],
        filename,
        folder: dir,
        size: '720x405',
      })
  })
}

/**
 * Convenience wrapper: generates a thumbnail in the OS temp directory
 * and returns its path. Caller is responsible for cleanup.
 */
export async function generateTempThumbnail(
  videoPath: string,
  timemarkSeconds = 3
): Promise<string> {
  const tmpDir = os.tmpdir()
  const outputPath = path.join(tmpDir, `thumb_${Date.now()}.jpg`)
  return withTimeout(
    generateVideoThumbnail(videoPath, outputPath, timemarkSeconds),
    30_000
  )
}

// ─── Video Metadata ───────────────────────────────────────────────────────────

export function getVideoMetadata(filePath: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, async (err, data) => {
      if (err) {
        reject(new Error(`ffprobe error: ${err.message}`))
        return
      }

      const videoStream = data.streams.find((s) => s.codec_type === 'video')
      if (!videoStream) {
        reject(new Error('No video stream found'))
        return
      }

      let sizeBytes = 0
      try {
        const stat = await fs.stat(filePath)
        sizeBytes = stat.size
      } catch {
        // non-critical
      }

      const fpsRaw = videoStream.avg_frame_rate ?? videoStream.r_frame_rate ?? '0/1'
      const [num, den] = fpsRaw.split('/').map(Number)
      const fps = den > 0 ? Math.round((num / den) * 10) / 10 : 0

      resolve({
        duration: Math.round((data.format.duration ?? 0) * 10) / 10,
        width: videoStream.width ?? 0,
        height: videoStream.height ?? 0,
        fps,
        codec: videoStream.codec_name ?? 'unknown',
        sizeBytes,
      })
    })
  })
}

// ─── Cleanup helpers ──────────────────────────────────────────────────────────

export async function removeTempFile(filePath: string): Promise<void> {
  try {
    await fs.unlink(filePath)
  } catch {
    // best-effort
  }
}

export const thumbnailService = {
  generateVideoThumbnail,
  generateTempThumbnail,
  getVideoMetadata,
  removeTempFile,
}

export default thumbnailService
