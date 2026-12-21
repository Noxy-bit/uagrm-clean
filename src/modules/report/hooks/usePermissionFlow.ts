// hooks/usePermissionFlow.ts
import { useState } from 'react'
import { flushSync } from 'react-dom'
import toast from 'react-hot-toast'

import { useCamera } from './useCamera'

export const usePermissionFlow = () => {
  const [showModal, setShowModal] = useState(false)

  const {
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
    isCompressing
  } = useCamera()

  const startFlow = async () => {
    flushSync(() => setShowModal(true))
    try {
      await startCamera()
    } catch (err) {
      closeModal()
      toast.error(err instanceof Error ? err.message : 'No se pudo iniciar la cámara')
    }
  }

  const capturePhoto = async () => {
    try {
      const file = await takePhoto()

      setShowModal(false)

      stopCameraStream()

      return file

    } catch (err) {
      console.error(err)

      toast.error('Error al capturar la fotografía')

      return null
    }
  }

  const closeModal = () => {
    stopCameraStream()

    setShowModal(false)

  }

  const reset = () => {
    resetPhoto()
  }

  return {
    // Estado
    showModal,

    // Cámara
    photo,
    photoMeta,
    photoPreview,
    isCompressing,
    videoRef,
    canvasRef,

    // Acciones
    startFlow,
    capturePhoto,
    selectPhoto,
    closeModal,
    reset,
    stopCamera: stopCameraStream
  }
}