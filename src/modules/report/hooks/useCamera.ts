// hooks/useCamera.ts
import { useState, useRef, useCallback } from 'react'

import { capturePhoto, requestCamera, stopCamera, waitForCameraReady } from '../services/permissionService'
import { compressImage, type CompressedImage } from '../lib/compressImage'

export type PhotoMeta = Pick<CompressedImage, 'bytes' | 'width' | 'height' | 'originalBytes' | 'mimeType'>

export const useCamera = () => {
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoMeta, setPhotoMeta] = useState<PhotoMeta | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [isCameraReady, setIsCameraReady] = useState(false)
  const [isCompressing, setIsCompressing] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const startCamera = useCallback(async () => {
    const video = videoRef.current
    if (!video) {
      setCameraError('Elemento de video no encontrado')
      return
    }

    try {
      setCameraError(null)
      const stream = await requestCamera(video)
      if (videoRef.current !== video) {
        stopCamera(stream)
        return
      }
      streamRef.current = stream
      await waitForCameraReady(video)
      if (videoRef.current !== video) return
      setIsCameraReady(true)
      return stream
    } catch (error) {
      if (videoRef.current !== video) return
      const errorMsg = error instanceof Error ? error.message : 'Error al iniciar cámara'
      setCameraError(errorMsg)
      throw new Error(errorMsg)
    }
  }, [])

  const preparePhoto = useCallback(async (load: () => Blob | Promise<Blob>) => {
    setIsCompressing(true)
    try {
      const raw = await load()
      const compressed = await compressImage(raw)

      setPhoto(compressed.file)

      setPhotoPreview((previousPreview) => {
        if (previousPreview) URL.revokeObjectURL(previousPreview)
        return URL.createObjectURL(compressed.file)
      })

      setPhotoMeta({
        bytes: compressed.bytes,
        width: compressed.width,
        height: compressed.height,
        originalBytes: compressed.originalBytes,
        mimeType: compressed.mimeType
      })

      return compressed.file
    } finally {
      setIsCompressing(false)
    }
  }, [])

  const takePhoto = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !isCameraReady) throw new Error('La cámara todavía no está lista')
    return preparePhoto(() => capturePhoto(video, canvas))
  }, [isCameraReady, preparePhoto])

  const selectPhoto = useCallback((file: File) => preparePhoto(() => file), [preparePhoto])

  const stopCameraStream = useCallback(() => {
    stopCamera(streamRef.current)
    streamRef.current = null
    setIsCameraReady(false)
  }, [])

  const resetPhoto = useCallback(() => {
    setPhotoPreview((previousPreview) => {
      if (previousPreview) URL.revokeObjectURL(previousPreview)
      return null
    })
    setPhoto(null)
    setPhotoMeta(null)
    setCameraError(null)
  }, [])

  return {
    photo,
    photoMeta,
    photoPreview,
    videoRef,
    canvasRef,
    startCamera,
    takePhoto,
    selectPhoto,
    stopCameraStream,
    resetPhoto,
    isCameraReady,
    isCompressing,
    cameraError
  }
}
