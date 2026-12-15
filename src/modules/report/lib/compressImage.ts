// modules/report/lib/compressImage.ts
// Client-side photo compression.
//
// Why this exists: the camera capture draws at the sensor's native resolution
// and the raw JPEG is several megabytes. Vercel Functions reject bodies over
// 4.5 MB, and the Supabase free tier only holds 1 GB of storage, so shipping
// full-resolution photos is not viable at zero cost.
//
// Pipeline: decode -> apply EXIF orientation -> downscale -> re-encode -> strip
// metadata. Drawing onto a canvas drops EXIF automatically, which also removes
// device fingerprints before the bytes leave the phone.

export const MAX_IMAGE_EDGE = 1280
export const TARGET_IMAGE_BYTES = 250 * 1024
/** Hard ceiling accepted by the API route. */
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024
export const MAX_DESCRIPTION_LENGTH = 500

const QUALITY_STEPS = [0.82, 0.72, 0.62, 0.52, 0.42] as const
const FALLBACK_SCALE = 0.75
const MAX_SCALE_PASSES = 2
const PREFERRED_MIME_TYPES = ['image/webp', 'image/jpeg'] as const

export interface CompressedImage {
  file: File
  width: number
  height: number
  bytes: number
  mimeType: string
  originalBytes: number
}

export interface CompressOptions {
  maxEdge?: number
  targetBytes?: number
  fileName?: string
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

interface EncodedCandidate {
  blob: Blob
  mimeType: string
  width: number
  height: number
}

const fitWithin = (width: number, height: number, maxEdge: number) => {
  const longest = Math.max(width, height)
  if (longest <= maxEdge) {
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
  }
  const ratio = maxEdge / longest
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio))
  }
}

const loadImageElement = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('No se pudo leer la imagen'))
    image.src = src
  })

interface DecodedImage {
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}

const decodeImage = async (input: Blob): Promise<DecodedImage> => {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(input, { imageOrientation: 'from-image' })
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close()
      }
    } catch {
      // Browser rejected the options object; fall back to the <img> path.
    }
  }

  const objectUrl = URL.createObjectURL(input)
  let image: HTMLImageElement
  try {
    image = await loadImageElement(objectUrl)
  } catch (error) {
    URL.revokeObjectURL(objectUrl)
    throw error
  }

  return {
    source: image,
    width: image.naturalWidth,
    height: image.naturalHeight,
    release: () => URL.revokeObjectURL(objectUrl)
  }
}

const createCanvas = (width: number, height: number): AnyCanvas => {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

const encodeCanvas = (canvas: AnyCanvas, mimeType: string, quality: number): Promise<Blob | null> => {
  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: mimeType, quality }).catch(() => null)
  }
  const htmlCanvas = canvas as HTMLCanvasElement
  return new Promise((resolve) => {
    htmlCanvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

/**
 * Encodes with the best supported format. Browsers silently fall back to PNG
 * when asked for a format they do not support, so a PNG result means "try the
 * next candidate".
 */
const encodeBestFormat = async (canvas: AnyCanvas, quality: number): Promise<EncodedCandidate | null> => {
  for (const mimeType of PREFERRED_MIME_TYPES) {
    const blob = await encodeCanvas(canvas, mimeType, quality)
    if (!blob) continue
    if (blob.type === 'image/png') continue
    return {
      blob,
      mimeType: blob.type || mimeType,
      width: (canvas as { width: number }).width,
      height: (canvas as { height: number }).height
    }
  }
  return null
}

const toFile = (blob: Blob, mimeType: string, fileName: string): File => {
  const extension = mimeType === 'image/webp' ? 'webp' : 'jpg'
  return new File([blob], `${fileName}.${extension}`, {
    type: mimeType,
    lastModified: Date.now()
  })
}

/**
 * Compresses an image to at most `maxEdge` on its longest side and, when
 * possible, under `targetBytes`.
 *
 * Never throws for "still too big": the caller receives the smallest encoding
 * achieved and decides what to do. It does throw when the browser cannot decode
 * or encode at all.
 */
export const compressImage = async (
  input: File | Blob,
  options: CompressOptions = {}
): Promise<CompressedImage> => {
  const maxEdge = options.maxEdge ?? MAX_IMAGE_EDGE
  const targetBytes = options.targetBytes ?? TARGET_IMAGE_BYTES
  const fileName = options.fileName ?? `report_${Date.now()}`

  if (input.size === 0) {
    throw new Error('La imagen está vacía')
  }

  const decoded = await decodeImage(input)

  try {
    const initial = fitWithin(decoded.width, decoded.height, maxEdge)
    let width = initial.width
    let height = initial.height
    let best: EncodedCandidate | null = null

    const canvas = createCanvas(width, height)
    const context = canvas.getContext('2d') as AnyContext | null
    if (!context) {
      throw new Error('No se pudo preparar el lienzo de compresión')
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    for (let scalePass = 0; scalePass <= MAX_SCALE_PASSES; scalePass += 1) {
      if (scalePass > 0) {
        width = Math.max(1, Math.round(width * FALLBACK_SCALE))
        height = Math.max(1, Math.round(height * FALLBACK_SCALE))
        canvas.width = width
        canvas.height = height
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
      }

      context.clearRect(0, 0, width, height)
      context.drawImage(decoded.source, 0, 0, width, height)

      for (const quality of QUALITY_STEPS) {
        const candidate = await encodeBestFormat(canvas, quality)
        if (!candidate) continue

        if (!best || candidate.blob.size < best.blob.size) {
          best = candidate
        }

        if (candidate.blob.size <= targetBytes) {
          return {
            file: toFile(candidate.blob, candidate.mimeType, fileName),
            width: candidate.width,
            height: candidate.height,
            bytes: candidate.blob.size,
            mimeType: candidate.mimeType,
            originalBytes: input.size
          }
        }
      }
    }

    if (!best) {
      throw new Error('El navegador no pudo procesar la imagen')
    }

    // Re-encoding an already-small file can grow it. In that case the original
    // is the better artifact.
    if (best.blob.size >= input.size) {
      const fallbackType = input.type.startsWith('image/') ? input.type : 'image/jpeg'
      return {
        file: toFile(input, fallbackType, fileName),
        width: decoded.width,
        height: decoded.height,
        bytes: input.size,
        mimeType: fallbackType,
        originalBytes: input.size
      }
    }

    return {
      file: toFile(best.blob, best.mimeType, fileName),
      width: best.width,
      height: best.height,
      bytes: best.blob.size,
      mimeType: best.mimeType,
      originalBytes: input.size
    }
  } finally {
    decoded.release()
  }
}

/** Human-readable size for the "photo ready" hint. */
export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
