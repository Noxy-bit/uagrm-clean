// services/permissionService.ts

export interface LocationCoords {
  lat: number
  lon: number
}

const GEOLOCATION_TIMEOUT_MS = 15_000
const CAMERA_READY_TIMEOUT_MS = 10_000

const describeGeolocationError = (error: GeolocationPositionError): string => {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Debes permitir la ubicación para continuar'
    case error.POSITION_UNAVAILABLE:
      return 'No pudimos obtener tu ubicación. Verifica tu GPS e intenta de nuevo'
    case error.TIMEOUT:
      return 'La ubicación tardó demasiado. Intenta de nuevo'
    default:
      return 'No se pudo obtener la ubicación'
  }
}

const describeCameraError = (error: unknown): string => {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'Debes permitir el acceso a la cámara para continuar'
    }
    if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') {
      return 'No encontramos una cámara disponible en este dispositivo'
    }
    if (error.name === 'NotReadableError') {
      return 'La cámara está siendo usada por otra aplicación'
    }
  }
  return 'No se pudo iniciar la cámara'
}

export const requestLocation = (options?: PositionOptions): Promise<LocationCoords> => {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocalización no soportada'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude
        })
      },
      (error) => reject(new Error(describeGeolocationError(error))),
      {
        enableHighAccuracy: true,
        timeout: GEOLOCATION_TIMEOUT_MS,
        maximumAge: 0,
        ...options
      }
    )
  })
}

export const requestCamera = async (videoElement: HTMLVideoElement): Promise<MediaStream> => {
  let stream: MediaStream

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' },
      audio: false
    })
  } catch (error) {
    throw new Error(describeCameraError(error))
  }

  videoElement.srcObject = stream
  await videoElement.play().catch(() => {
    // Some browsers reject play() while the element is still mounting; the
    // canplay wait below covers that case.
  })

  return stream
}

/** Waits until the video element has real frames to draw. */
export const waitForCameraReady = (videoElement: HTMLVideoElement): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (videoElement.readyState >= 2 && videoElement.videoWidth > 0) {
      resolve()
      return
    }

    const cleanup = () => {
      clearTimeout(timer)
      videoElement.removeEventListener('canplay', onReady)
    }

    const onReady = () => {
      cleanup()
      resolve()
    }

    const timer = setTimeout(() => {
      cleanup()
      reject(new Error('La cámara tardó demasiado en iniciar'))
    }, CAMERA_READY_TIMEOUT_MS)

    videoElement.addEventListener('canplay', onReady, { once: true })
  })
}

/**
 * Grabs the current video frame as a raw, full-resolution JPEG.
 *
 * NOTE: the previous implementation returned a Promise that never settled when
 * the canvas context was unavailable or `toBlob` produced null, which left the
 * UI stuck on "ENVIANDO..." forever. Every failure path now rejects.
 *
 * The result is intentionally uncompressed: `compressImage` in
 * `lib/compressImage.ts` owns the downscale + target-size step.
 */
export const capturePhoto = async (
  videoElement: HTMLVideoElement,
  canvasElement: HTMLCanvasElement
): Promise<File> => {
  const context = canvasElement.getContext('2d')
  if (!context) {
    throw new Error('No se pudo acceder al lienzo de captura')
  }

  const width = videoElement.videoWidth
  const height = videoElement.videoHeight

  if (!width || !height) {
    throw new Error('La cámara todavía no está lista')
  }

  canvasElement.width = width
  canvasElement.height = height
  context.drawImage(videoElement, 0, 0, width, height)

  const blob = await new Promise<Blob | null>((resolve) => {
    canvasElement.toBlob((result) => resolve(result), 'image/jpeg', 0.92)
  })

  if (!blob) {
    throw new Error('No se pudo generar la fotografía')
  }

  return new File([blob], `report_${Date.now()}.jpg`, { type: 'image/jpeg' })
}

export const stopCamera = (stream: MediaStream | null) => {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop())
  }
}
